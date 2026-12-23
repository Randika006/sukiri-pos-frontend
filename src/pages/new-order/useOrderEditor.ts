import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import * as api from '@/api/orders'
import { ApiError, isAnswerLost, toApiError } from '@/api/errors'
import { useApproval } from '@/hooks/useApproval'
import { readOrder, reloadOrder, storeOrder, useOrder } from '@/hooks/useOrders'
import { menuKey } from '@/hooks/useMenu'
import { ingredientsKey } from '@/hooks/useStock'
import type { Item } from '@/types/menu'
import type { Order, OrderCustomer, OrderLine, OrderType } from '@/types/order'

/** What is chosen before the first item. The order is saved on the server from the first item on. */
export type Draft = { orderType: OrderType; tableRef: string; customer: OrderCustomer | null }

type DetailsChange = { tableRef?: string; customer?: OrderCustomer | null }

const seen = ({ quantity, notes }: OrderLine): api.LineBefore => ({ quantity, notes })

/** A line that another tap on the same item can add to */
const isPlain = (line: OrderLine) => line.status === 'PENDING' && !line.notes && !line.discount

/**
 * Every change to the order on screen. Changes are sent one at a time, in the order they were made, so quick taps are
 * never lost and each starts from the latest order.
 */
export function useOrderEditor(savedId: number | undefined, draft: Draft, onCreated: (id: number) => void) {
  const queryClient = useQueryClient()
  const query = useOrder(savedId)
  const { withApproval, approvalDialog } = useApproval()
  const orderId = useRef(savedId)
  /** The key of a new order whose answer was lost. It may exist, so that is found out before anything else. */
  const unanswered = useRef<string>(undefined)
  /**
   * Kept until it is certain whether the ticket was issued, so that pressing Send again cannot issue a second one.
   * It is only for these lines: with any others, the server would take the new ones for the earlier ticket.
   */
  const unansweredSend = useRef<{ requestKey: string; lines: string }>(undefined)
  const failedChanges = useRef(0)
  /** Items tapped but not yet saved */
  const [adding, setAdding] = useState<string[]>([])
  const onScreen = useRef(false)

  useEffect(() => {
    onScreen.current = true
    return () => {
      onScreen.current = false
    }
  }, [])

  const { mutateAsync, isPending } = useMutation({
    scope: { id: 'order' },
    mutationFn: (change: () => Promise<Order>) => change(),
    onSuccess: (order) => storeOrder(queryClient, order),
    onError: () => {
      failedChanges.current++
      if (orderId.current !== undefined) {
        void reloadOrder(queryClient, orderId.current)
      }
    },
  })

  /** For changes made with one tap. Dialogs show a failure themselves. Returns whether it was saved. */
  async function run(change: () => Promise<Order>): Promise<boolean> {
    try {
      await mutateAsync(change)
      return true
    } catch (error) {
      const { message } = toApiError(error)
      // The same message is shown once, however many taps failed.
      toast.error(message, { id: message })
      return false
    }
  }

  function current(): Order {
    const order = orderId.current === undefined ? undefined : readOrder(queryClient, orderId.current)
    if (!order) {
      throw new Error('There is no order yet')
    }
    return order
  }

  /** Repeats a tap on the latest order when another till changed it meanwhile, so neither change is lost. */
  async function onLatest(change: () => Promise<Order>): Promise<Order> {
    try {
      return await change()
    } catch (error) {
      if (toApiError(error).code !== 'STALE_DATA') {
        throw error
      }
      storeOrder(queryClient, await api.getOrder(current().id))
      return change()
    }
  }

  function start(created: Order) {
    unanswered.current = undefined
    orderId.current = created.id
    storeOrder(queryClient, created)
    if (onScreen.current) {
      onCreated(created.id)
    }
    return created
  }

  async function create(item: Item): Promise<Order> {
    let requestKey = unanswered.current ?? crypto.randomUUID()
    if (unanswered.current) {
      const saved = await api.findOrderByKey(unanswered.current)
      if (saved?.status === 'DRAFT' && saved.orderType === draft.orderType) {
        const order = start(saved)
        await saveDetails({ tableRef: draft.tableRef, customer: draft.customer })
        return addTo(readOrder(queryClient, order.id) ?? order, item)
      }
      if (saved) {
        requestKey = crypto.randomUUID()
        if (saved.status === 'DRAFT') {
          // The type of an order cannot change, and nothing of this one was sent to the kitchen.
          await api.cancelOrder(saved.id, '')
        }
      }
    }
    try {
      return start(
        await api.createOrder({
          requestKey,
          orderType: draft.orderType,
          tableRef: draft.tableRef,
          customerId: draft.customer?.id ?? null,
          lines: [{ itemId: item.id, quantity: 1 }],
        }),
      )
    } catch (error) {
      if (orderId.current === undefined) {
        unanswered.current = isAnswerLost(error) ? requestKey : undefined
      }
      throw error
    }
  }

  function addTo(order: Order, item: Item): Promise<Order> {
    const line = order.lines.find((line) => line.itemId === item.id && isPlain(line))
    return line && line.quantity < 999
      ? api.updateOrderLine(order.id, line.id, { quantity: line.quantity + 1, notes: '', before: seen(line) })
      : api.addOrderLine(order.id, { requestKey: crypto.randomUUID(), itemId: item.id, quantity: 1 })
  }

  async function saveDetails(details: DetailsChange): Promise<Order> {
    const { id, tableRef, customer } = current()
    const chosen = details.customer === undefined ? customer : details.customer
    const saved = await api.updateOrderDetails(id, {
      tableRef: details.tableRef ?? tableRef ?? '',
      customerId: chosen?.id ?? null,
      before: { tableRef, customerId: customer?.id ?? null },
    })
    storeOrder(queryClient, saved)
    return saved
  }

  async function send(): Promise<Order> {
    const order = current()
    const lines = order.lines
      .filter(({ status }) => status === 'PENDING')
      .map(({ id }) => id)
      .join()
    const requestKey =
      unansweredSend.current?.lines === lines ? unansweredSend.current.requestKey : crypto.randomUUID()
    unansweredSend.current = { requestKey, lines }
    try {
      const sent = await api.sendOrder(order.id, requestKey)
      unansweredSend.current = undefined
      void queryClient.invalidateQueries({ queryKey: ingredientsKey })
      void queryClient.invalidateQueries({ queryKey: menuKey })
      return sent
    } catch (error) {
      if (!isAnswerLost(error)) {
        unansweredSend.current = undefined
      }
      throw error
    }
  }

  const saveLine = (lineId: number, line: { quantity: number; notes: string }, before: api.LineBefore) =>
    withApproval((approval) => api.updateOrderLine(current().id, lineId, { ...line, before, approval }))

  return {
    query,
    approvalDialog,
    isPending,
    adding,
    addItem: async (item: Item) => {
      setAdding((names) => [...names, item.name])
      await run(() => (orderId.current === undefined ? create(item) : onLatest(() => addTo(current(), item))))
      setAdding((names) => names.toSpliced(names.indexOf(item.name), 1))
    },
    changeQuantity: (lineId: number, by: 1 | -1) =>
      run(() => onLatest(() => {
        const line = current().lines.find(({ id }) => id === lineId)
        if (!line || line.quantity + by < 1 || line.quantity + by > 999) {
          return Promise.resolve(current())
        }
        return saveLine(lineId, { quantity: line.quantity + by, notes: line.notes ?? '' }, seen(line))
      })),
    removeLine: (lineId: number) =>
      run(() => withApproval((approval) => api.removeOrderLine(current().id, lineId, approval))),
    /** @param before the line as it was when the change was typed */
    saveLine: (lineId: number, line: { quantity: number; notes: string }, before: api.LineBefore) =>
      mutateAsync(() => saveLine(lineId, line, before)),
    saveDiscount: (lineId: number | undefined, discount: api.DiscountChange) =>
      mutateAsync(() => withApproval((approval) => api.discountOrder(current().id, lineId, { ...discount, approval }))),
    saveDetails: (details: DetailsChange) => run(() => onLatest(() => saveDetails(details))),
    /** Waits for the changes made before it. If one of them fails, the kitchen must not get the order as it was. */
    send: () => {
      const failedBefore = failedChanges.current
      return mutateAsync(() => {
        if (failedChanges.current > failedBefore) {
          throw new ApiError(
            'CHANGE_NOT_SAVED',
            'Not sent, because a change before it was not saved. Check the order, then send it again.',
          )
        }
        return send()
      })
    },
    /** The order as it is now, which may be newer than the one on screen */
    latest: () => (orderId.current === undefined ? undefined : readOrder(queryClient, orderId.current)),
    cancelLine: (lineId: number, reason: string) =>
      mutateAsync(() => withApproval((approval) => api.cancelOrderLine(current().id, lineId, reason, approval))),
    cancel: (reason: string) =>
      mutateAsync(() => withApproval((approval) => api.cancelOrder(current().id, reason, approval))),
  }
}
