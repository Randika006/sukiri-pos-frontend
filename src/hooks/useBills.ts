import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/api/bills'
import type { Order } from '@/types/order'
import { isPrinting } from '@/types/print'
import { menuKey } from './useMenu'
import { reloadOrder, storeOrder } from './useOrders'
import { shiftsKey } from './useShifts'

export const billsKey = ['bills']

/** Asks again every second while the bill is still being printed. */
export function useBill(orderId: number) {
  return useQuery({
    queryKey: [...billsKey, orderId],
    queryFn: () => api.getBill(orderId),
    refetchInterval: ({ state }) => (isPrinting(state.data?.lastPrint) ? 1000 : false),
  })
}

/** Asked for afresh each time it is opened */
export function useBillPreview(orderId: number) {
  return useQuery({
    queryKey: [...billsKey, orderId, 'preview'],
    queryFn: () => api.previewBill(orderId),
    gcTime: 0,
  })
}

export function usePrintBill(orderId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.printBill(orderId),
    onSuccess: (bill) => queryClient.setQueryData([...billsKey, orderId], bill),
    onError: () => reloadOrder(queryClient, orderId),
  })
}

/** For a payment or a void: both change the order, its bill and the drawer. */
function useMoneyChange<Input>(orderId: number, change: (input: Input) => Promise<Order>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: change,
    onSuccess: (order) => {
      storeOrder(queryClient, order)
      void queryClient.invalidateQueries({ queryKey: shiftsKey })
    },
    // Another till may have changed or paid it, or the answer was lost.
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: shiftsKey })
      return reloadOrder(queryClient, orderId)
    },
  })
}

export function usePayOrder(orderId: number) {
  const queryClient = useQueryClient()
  return useMoneyChange(orderId, async (payment: api.NewPayment) => {
    const order = await api.payOrder(orderId, payment)
    if (payment.sendToKitchen) {
      // Sending uses stock, so something may have run out.
      void queryClient.invalidateQueries({ queryKey: menuKey })
    }
    return order
  })
}

export function useVoidOrder(orderId: number) {
  return useMoneyChange(orderId, (request: api.OrderVoid) => api.voidOrder(orderId, request))
}
