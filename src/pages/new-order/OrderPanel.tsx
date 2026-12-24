import { Ban, Banknote, ChefHat, Eye, Minus, Pencil, Percent, Plus, Printer, Trash2, UserRound, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { IconButton } from '@/components/common/IconButton'
import { Money } from '@/components/common/Money'
import { CustomerPicker } from '@/components/customer/CustomerPicker'
import { BillPreviewDialog } from '@/components/order/BillPreviewDialog'
import { BillSection } from '@/components/order/BillSection'
import { KitchenTickets } from '@/components/order/KitchenTickets'
import { OrderTotals } from '@/components/order/OrderTotals'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useOnePress } from '@/hooks/useOnePress'
import { usePrintBill } from '@/hooks/useBills'
import { formatOrderNumber } from '@/lib/order'
import { formatPhone } from '@/lib/phone'
import { describeSendFailure } from '@/lib/shortage'
import { cn } from '@/lib/utils'
import type { Order, OrderCustomer, OrderLine, OrderType } from '@/types/order'
import { tableSchema } from '@/validation/order'
import { CancelDialog } from './CancelDialog'
import { DiscountDialog } from './DiscountDialog'
import { LineDialog } from './LineDialog'
import { OpenOrders } from './OpenOrders'
import { PaymentDialog } from './PaymentDialog'
import type { Draft, useOrderEditor } from './useOrderEditor'

type OrderPanelProps = {
  /** Undefined until the first item is chosen */
  order?: Order
  draft: Draft
  onDraftChange: (draft: Draft) => void
  editor: ReturnType<typeof useOrderEditor>
}

type LineDialogKind = 'line' | 'lineDiscount' | 'cancelLine'
type OpenDialog = { kind: 'customer' | 'discount' | 'cancel' | 'payment' } | { kind: LineDialogKind; lineId: number }

const typeNames: Record<OrderType, string> = { DINE_IN: 'Dine-in', TAKEAWAY: 'Takeaway' }

export function OrderPanel({ order, draft, onDraftChange, editor }: OrderPanelProps) {
  const [dialog, setDialog] = useState<OpenDialog>()
  const [sending, setSending] = useState(false)
  const [sendFailure, setSendFailure] = useState<{ order: Order; message?: string; table?: string }>()
  const scroller = useScrollToChange(order)
  const close = () => setDialog(undefined)
  const { orderType, tableRef, customer } = order ?? draft
  const chosenLine =
    dialog && 'lineId' in dialog ? order?.lines.find(({ id }) => id === dialog.lineId) : undefined

  const toSend = order?.lines.filter(({ status }) => status === 'PENDING').length ?? 0

  // Takeaway is usually paid first, and then sent in the same step (PAY-10).
  const canPayAndSend = orderType === 'TAKEAWAY' && toSend > 0

  // Otherwise everything must be with the kitchen before the customer is asked to pay (ORD-05).
  const canBill = toSend === 0 && order?.lines.some(({ status }) => status === 'SENT')

  async function send(order: Order) {
    setSendFailure(undefined)
    setSending(true)
    try {
      await editor.send()
      toast.success(`Order ${formatOrderNumber(order.id)} was sent to the kitchen.`)
    } catch (error) {
      const table = toApiError(error).problem?.errors?.find(({ field }) => field === 'tableRef')?.message
      setSendFailure({ order: editor.latest() ?? order, ...(table ? { table } : { message: describeSendFailure(error) }) })
    } finally {
      setSending(false)
    }
  }

  function chooseCustomer(chosen: OrderCustomer | null) {
    if (order) {
      editor.saveDetails({ customer: chosen })
    } else {
      onDraftChange({ ...draft, customer: chosen })
    }
    close()
  }

  return (
    <aside
      id="order"
      aria-label="Order"
      aria-busy={editor.isPending}
      className="flex min-w-0 flex-col rounded-xl border bg-card md:self-start till:max-h-full till:overflow-hidden"
    >
      {/* On tills only this part scrolls, so the total and the buttons below it are always in view. */}
      <div ref={scroller} className="flex min-h-0 flex-col gap-3 p-4 pt-3 till:overflow-y-auto">
        {order ? (
          <p className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{typeNames[orderType]}.</span> To change it, cancel and start
            again.
          </p>
        ) : (
          <div role="group" aria-label="Order type" className="grid grid-cols-2 gap-2">
            {(['DINE_IN', 'TAKEAWAY'] as const).map((type) => (
              <Button
                key={type}
                variant={type === orderType ? 'default' : 'outline'}
                aria-pressed={type === orderType}
                onClick={() => onDraftChange({ ...draft, orderType: type })}
              >
                {typeNames[type]}
              </Button>
            ))}
          </div>
        )}
        <div className={cn('grid gap-2', orderType === 'DINE_IN' && !customer && 'grid-cols-2 md:max-lg:grid-cols-1')}>
          {orderType === 'DINE_IN' && (
            <TableField
              key={tableRef}
              saved={tableRef ?? ''}
              problem={sendFailure?.order === order ? sendFailure?.table : undefined}
              onSave={(table) =>
                order ? editor.saveDetails({ tableRef: table }) : onDraftChange({ ...draft, tableRef: table })
              }
            />
          )}
          <div className="flex min-w-0 items-center gap-1">
            <Button
              variant="outline"
              className="min-w-0 flex-1 justify-start px-3"
              onClick={() => setDialog({ kind: 'customer' })}
            >
              <UserRound aria-hidden="true" />
              <span className="truncate">{customer ? `${customer.name}, ${formatPhone(customer.phone)}` : 'Walk-in'}</span>{' '}
              {!customer && <span className="sr-only">customer</span>}
            </Button>
            {customer && (
              <IconButton icon={X} label={`Remove ${customer.name}`} onClick={() => chooseCustomer(null)} />
            )}
          </div>
        </div>

        {!order || order.lines.length === 0 ? (
          editor.adding.length === 0 && <p className="py-6 text-center text-muted-foreground">Tap an item to add it.</p>
        ) : (
          <ul aria-label="Items in the order" className="divide-y border-y">
            {order.lines.map((line) => (
              <LineRow
                key={line.id}
                line={line}
                editor={editor}
                onOpen={(kind) => setDialog({ kind, lineId: line.id })}
              />
            ))}
          </ul>
        )}
        {editor.adding.length > 0 && <Adding names={editor.adding} />}
        {!order && editor.adding.length === 0 && <OpenOrders />}
        {order && (
          <>
            <OrderTotals order={order} withTotal={false} />
            <BillSection orderId={order.id} />
            <KitchenTickets orderId={order.id} />
          </>
        )}
      </div>

      {order && (
        <div className="flex shrink-0 flex-col gap-2 border-t p-4 pt-3">
          <p className="flex items-baseline justify-between gap-4 text-lg font-semibold">
            Total <Money amount={order.total} className="text-xl" />
          </p>
          {/* A failure is about the order as it was. Any change to it may have solved the problem. */}
          {sendFailure?.order === order && <ErrorMessage>{sendFailure.message}</ErrorMessage>}
          {canPayAndSend && (
            // The total to pay must include every tap.
            <Button size="lg" disabled={sending || editor.isPending} onClick={() => setDialog({ kind: 'payment' })}>
              <Banknote aria-hidden="true" />
              Pay and send
            </Button>
          )}
          {toSend > 0 && (
            // Not disabled by other changes: leaving the table box saves it, and that must not swallow this tap.
            <Button
              size={canPayAndSend ? 'default' : 'lg'}
              variant={canPayAndSend ? 'outline' : 'default'}
              disabled={sending}
              onClick={() => send(order)}
            >
              <ChefHat aria-hidden="true" />
              {sending
                ? 'Sending…'
                : order.status === 'DRAFT'
                  ? 'Send to kitchen'
                  : `Send ${toSend} more to kitchen`}
            </Button>
          )}
          {canBill && <BillButtons orderId={order.id} onPay={() => setDialog({ kind: 'payment' })} />}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              disabled={order.lines.length === 0}
              onClick={() => setDialog({ kind: 'discount' })}
            >
              <Percent aria-hidden="true" />
              {order.discount ? 'Edit discount' : 'Discount'}
            </Button>
            <Button variant="destructive" onClick={() => setDialog({ kind: 'cancel' })}>
              Cancel order
            </Button>
          </div>
        </div>
      )}

      {dialog?.kind === 'customer' && (
        <CustomerPicker
          description="An order does not need a customer."
          canAdd
          onChoose={chooseCustomer}
          onClose={close}
        />
      )}
      {dialog?.kind === 'discount' && order && (
        <DiscountDialog
          title="Discount on the order"
          discount={order.discount}
          onSave={(discount) => editor.saveDiscount(undefined, discount)}
          onClose={close}
        />
      )}
      {dialog?.kind === 'lineDiscount' && chosenLine && (
        <DiscountDialog
          title={`Discount on ${chosenLine.itemName}`}
          discount={chosenLine.discount}
          onSave={(discount) => editor.saveDiscount(chosenLine.id, discount)}
          onClose={close}
        />
      )}
      {dialog?.kind === 'line' && chosenLine && (
        <LineDialog line={chosenLine} onSave={(changes, before) => editor.saveLine(chosenLine.id, changes, before)} onClose={close} />
      )}
      {dialog?.kind === 'payment' && order && <PaymentDialog order={order} onClose={close} />}
      {dialog?.kind === 'cancelLine' && chosenLine && (
        <CancelDialog
          title={`Cancel ${chosenLine.quantity} × ${chosenLine.itemName}?`}
          submitLabel="Cancel the item"
          keepLabel="Keep item"
          onCancelled={(reason) => editor.cancelLine(chosenLine.id, reason)}
          onClose={close}
        />
      )}
      {dialog?.kind === 'cancel' && order?.status === 'SENT' && (
        <CancelDialog
          title={`Cancel order ${formatOrderNumber(order.id)}?`}
          submitLabel="Cancel the order"
          keepLabel="Keep order"
          onCancelled={async (reason) => {
            await editor.cancel(reason)
            toast.success(`Order ${formatOrderNumber(order.id)} was cancelled.`)
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === 'cancel' && order?.status === 'DRAFT' && (
        <ConfirmDialog
          title={`Cancel order ${formatOrderNumber(order.id)}?`}
          description="Nothing was sent to the kitchen, so no stock was used. A cancelled order cannot be opened again."
          confirmLabel="Cancel the order"
          cancelLabel="Keep order"
          pendingLabel="Cancelling…"
          onConfirm={async () => {
            await editor.cancel('')
            toast.success(`Order ${formatOrderNumber(order.id)} was cancelled.`)
          }}
          onClose={close}
        />
      )}
    </aside>
  )
}

/** Shows the line that was just added or changed. It moves only the list, never the page, which on a phone shows the menu. */
function useScrollToChange(order: Order | undefined) {
  const scroller = useRef<HTMLDivElement>(null)
  const before = useRef<Map<number, number>>(undefined)

  useEffect(() => {
    if (!order) {
      return
    }
    const earlier = before.current
    before.current = new Map(order.lines.map(({ id, quantity }) => [id, quantity]))
    const changed = earlier && order.lines.find(({ id, quantity }) => earlier.get(id) !== quantity)
    const list = scroller.current
    const row = changed && list?.querySelector<HTMLElement>(`[data-line="${changed.id}"]`)
    if (!row) {
      return
    }
    const view = list!.getBoundingClientRect()
    const { top, bottom } = row.getBoundingClientRect()
    if (bottom > view.bottom) {
      list!.scrollTop += bottom - view.bottom
    } else if (top < view.top) {
      list!.scrollTop -= view.top - top
    }
  }, [order])

  return scroller
}

/** Shown only when saving takes a moment, so that nobody taps again. The taps are already counted. */
function Adding({ names }: { names: string[] }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 400)
    return () => clearTimeout(timer)
  }, [])
  return (
    <p role="status" className="min-h-5 text-sm text-muted-foreground">
      {slow && `Adding ${[...new Set(names)].map((name) => `${names.filter((n) => n === name).length} × ${name}`).join(', ')}…`}
    </p>
  )
}

function BillButtons({ orderId, onPay }: { orderId: number; onPay: () => void }) {
  const printBill = usePrintBill(orderId)
  const { busy, once } = useOnePress()
  const [previewing, setPreviewing] = useState(false)
  return (
    <div className="grid grid-cols-[1fr_auto] gap-x-1 gap-y-2">
      <Button size="lg" className="col-span-2" onClick={onPay}>
        <Banknote aria-hidden="true" />
        Take payment
      </Button>
      <Button
        variant="outline"
        disabled={busy}
        onClick={() =>
          once(async () => {
            try {
              await printBill.mutateAsync()
              toast.success('The bill was sent to the printer.')
            } catch (error) {
              toast.error(`The bill was not printed. ${toApiError(error).message}`)
            }
          })
        }
      >
        <Printer aria-hidden="true" />
        Print bill
      </Button>
      <IconButton icon={Eye} label="Preview the bill" onClick={() => setPreviewing(true)} />
      {previewing && <BillPreviewDialog orderId={orderId} onClose={() => setPreviewing(false)} />}
    </div>
  )
}

/** Saved when the cashier leaves the box or presses Enter */
type TableFieldProps = {
  saved: string
  /** Why the order was not sent. The box is then shown and selected. */
  problem?: string
  onSave: (table: string) => void | Promise<boolean>
}

function TableField({ saved, problem, onSave }: TableFieldProps) {
  const box = useRef<HTMLInputElement>(null)
  const id = useId()
  const [value, setValue] = useState(saved)
  const [typingError, setError] = useState<string>()
  const error = typingError ?? problem

  useEffect(() => {
    if (problem) {
      box.current?.focus()
    }
  }, [problem])

  async function save() {
    const table = value.trim()
    try {
      tableSchema.validateSync(table)
    } catch (failure) {
      setError((failure as Error).message)
      return
    }
    setError(undefined)
    if (table !== saved && (await onSave(table)) === false) {
      // Show the table that a ticket would have, unless something else was typed meanwhile.
      setValue((typed) => (typed.trim() === table ? saved : typed))
    }
  }

  return (
    <div className="min-w-0 space-y-1">
      <div className="relative">
        <Label htmlFor={id} className="absolute inset-y-0 left-3 text-muted-foreground">
          Table
        </Label>
        <Input
          ref={box}
          id={id}
          className="pl-15"
          value={value}
          placeholder="Name"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={error && `${id}-error`}
          onChange={(event) => setValue(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => event.key === 'Enter' && save()}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

type LineRowProps = {
  line: OrderLine
  editor: OrderPanelProps['editor']
  onOpen: (kind: LineDialogKind) => void
}

function LineRow({ line, editor, onOpen }: LineRowProps) {
  const pending = line.status === 'PENDING'
  const cancelled = line.status === 'CANCELLED'
  return (
    <li data-line={line.id} className="py-1.5">
      <div className="flex justify-between gap-3">
        <span className={cn('font-medium wrap-anywhere', cancelled && 'text-muted-foreground line-through')}>
          {line.itemName}
        </span>
        <Money
          amount={line.lineTotal}
          className={cn('font-medium', cancelled && 'text-muted-foreground line-through')}
        />
      </div>
      {line.notes && <p className="text-sm wrap-anywhere">Note: {line.notes}</p>}
      {line.discount && (
        <p className="text-sm">
          Discount <Money amount={line.discount.amount} />
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        {pending ? (
          <div className="-ml-3 flex items-center">
            <IconButton
              icon={Minus}
              label={`One less ${line.itemName}`}
              disabled={line.quantity === 1}
              onClick={() => editor.changeQuantity(line.id, -1)}
            />
            <span aria-label={`Quantity of ${line.itemName}`} role="status" className="min-w-8 text-center tabular-nums">
              {line.quantity}
            </span>
            <IconButton
              icon={Plus}
              label={`One more ${line.itemName}`}
              disabled={line.quantity === 999}
              onClick={() => editor.changeQuantity(line.id, 1)}
            />
          </div>
        ) : (
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span>
              {line.quantity} × <Money amount={line.unitPrice} />
            </span>
            <Badge variant={cancelled ? 'outline' : 'secondary'}>{cancelled ? 'Cancelled' : 'Sent'}</Badge>
          </p>
        )}
        <div className="flex">
          {pending && (
            <IconButton icon={Pencil} label={`Note for ${line.itemName}`} onClick={() => onOpen('line')} />
          )}
          {!cancelled && (
            <IconButton
              icon={Percent}
              label={`Discount on ${line.itemName}`}
              onClick={() => onOpen('lineDiscount')}
            />
          )}
          {line.status === 'SENT' && (
            <IconButton icon={Ban} label={`Cancel ${line.itemName}`} onClick={() => onOpen('cancelLine')} />
          )}
          {pending && (
            <IconButton icon={Trash2} label={`Remove ${line.itemName}`} onClick={() => editor.removeLine(line.id)} />
          )}
        </div>
      </div>
    </li>
  )
}
