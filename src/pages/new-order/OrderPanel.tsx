import { Minus, Pencil, Percent, Plus, Trash2, UserRound, X } from 'lucide-react'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { IconButton } from '@/components/common/IconButton'
import { Money } from '@/components/common/Money'
import { OrderTotals } from '@/components/order/OrderTotals'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatOrderNumber } from '@/lib/order'
import { formatPhone } from '@/lib/phone'
import type { Order, OrderCustomer, OrderLine, OrderType } from '@/types/order'
import { tableSchema } from '@/validation/order'
import { CustomerPicker } from './CustomerPicker'
import { DiscountDialog } from './DiscountDialog'
import { LineDialog } from './LineDialog'
import type { Draft, useOrderEditor } from './useOrderEditor'

type OrderPanelProps = {
  /** Undefined until the first item is chosen */
  order?: Order
  draft: Draft
  onDraftChange: (draft: Draft) => void
  editor: ReturnType<typeof useOrderEditor>
}

type OpenDialog = { kind: 'customer' | 'discount' | 'cancel' } | { kind: 'line' | 'lineDiscount'; lineId: number }

const typeNames: Record<OrderType, string> = { DINE_IN: 'Dine-in', TAKEAWAY: 'Takeaway' }

export function OrderPanel({ order, draft, onDraftChange, editor }: OrderPanelProps) {
  const [dialog, setDialog] = useState<OpenDialog>()
  const close = () => setDialog(undefined)
  const { orderType, tableRef, customer } = order ?? draft
  const chosenLine =
    dialog && 'lineId' in dialog ? order?.lines.find(({ id }) => id === dialog.lineId) : undefined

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
      aria-label="Order"
      aria-busy={editor.isPending}
      className="flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 md:sticky md:top-0 md:max-h-[calc(100dvh-3rem)] md:self-start md:overflow-y-auto"
    >
      <div role="group" aria-label="Order type" className="grid grid-cols-2 gap-2">
        {(['DINE_IN', 'TAKEAWAY'] as const).map((type) => (
          <Button
            key={type}
            variant={type === orderType ? 'default' : 'outline'}
            aria-pressed={type === orderType}
            disabled={order !== undefined && type !== orderType}
            title={order && type !== orderType ? 'To change the type, cancel this order and start again.' : undefined}
            onClick={() => !order && onDraftChange({ ...draft, orderType: type })}
          >
            {typeNames[type]}
          </Button>
        ))}
      </div>
      {orderType === 'DINE_IN' && (
        <TableField
          key={tableRef}
          saved={tableRef ?? ''}
          onSave={(table) =>
            order ? editor.saveDetails({ tableRef: table }) : onDraftChange({ ...draft, tableRef: table })
          }
        />
      )}
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          className="min-w-0 flex-1 justify-start"
          onClick={() => setDialog({ kind: 'customer' })}
        >
          <UserRound aria-hidden="true" />
          <span className="truncate">
            {customer ? `${customer.name}, ${formatPhone(customer.phone)}` : 'Walk-in customer'}
          </span>
        </Button>
        {customer && <IconButton icon={X} label={`Remove ${customer.name}`} onClick={() => chooseCustomer(null)} />}
      </div>

      {!order || order.lines.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground">Tap an item to add it.</p>
      ) : (
        <ul aria-label="Items in the order" className="divide-y border-y">
          {order.lines.map((line) => (
            <LineRow key={line.id} line={line} editor={editor} onOpen={(kind) => setDialog({ kind, lineId: line.id })} />
          ))}
        </ul>
      )}

      {order && (
        <>
          <OrderTotals order={order} />
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              disabled={order.lines.length === 0}
              onClick={() => setDialog({ kind: 'discount' })}
            >
              <Percent aria-hidden="true" />
              {order.discount ? 'Edit discount' : 'Discount'}
            </Button>
            {order.status === 'DRAFT' && (
              <Button variant="destructive" onClick={() => setDialog({ kind: 'cancel' })}>
                Cancel order
              </Button>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            The order is saved. Sending it to the kitchen and taking payment have not been built yet.
          </p>
        </>
      )}

      {dialog?.kind === 'customer' && <CustomerPicker onChoose={chooseCustomer} onClose={close} />}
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
        <LineDialog line={chosenLine} onSave={(changes) => editor.saveLine(chosenLine.id, changes)} onClose={close} />
      )}
      {dialog?.kind === 'cancel' && order && (
        <ConfirmDialog
          title={`Cancel order ${formatOrderNumber(order.id)}?`}
          description="Nothing was sent to the kitchen, so no stock was used. A cancelled order cannot be opened again."
          confirmLabel="Cancel the order"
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

/** Saved when the cashier leaves the box or presses Enter */
function TableField({ saved, onSave }: { saved: string; onSave: (table: string) => void }) {
  const id = useId()
  const [value, setValue] = useState(saved)
  const [error, setError] = useState<string>()

  function save() {
    const table = value.trim()
    try {
      tableSchema.validateSync(table)
    } catch (failure) {
      setError((failure as Error).message)
      return
    }
    setError(undefined)
    if (table !== saved) {
      onSave(table)
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Table</Label>
      <Input
        id={id}
        value={value}
        placeholder="Number or name"
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={error && `${id}-error`}
        onChange={(event) => setValue(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => event.key === 'Enter' && save()}
      />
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
  onOpen: (kind: 'line' | 'lineDiscount') => void
}

function LineRow({ line, editor, onOpen }: LineRowProps) {
  const pending = line.status === 'PENDING'
  return (
    <li className="space-y-1 py-3">
      <div className="flex justify-between gap-3">
        <span className="font-medium wrap-anywhere">{line.itemName}</span>
        <Money amount={line.lineTotal} className="font-medium" />
      </div>
      <p className="text-sm text-muted-foreground">
        {!pending && `${line.quantity} × `}
        <Money amount={line.unitPrice} /> each
      </p>
      {line.notes && <p className="text-sm wrap-anywhere">Note: {line.notes}</p>}
      {line.discount && (
        <p className="text-sm">
          Discount <Money amount={line.discount.amount} />
        </p>
      )}
      <div className="flex items-center justify-between">
        {pending ? (
          <div className="flex items-center">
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
          <Badge variant="secondary">{line.status === 'SENT' ? 'Sent' : 'Cancelled'}</Badge>
        )}
        <div className="flex">
          {pending && (
            <IconButton icon={Pencil} label={`Note for ${line.itemName}`} onClick={() => onOpen('line')} />
          )}
          {line.status !== 'CANCELLED' && (
            <IconButton
              icon={Percent}
              label={`Discount on ${line.itemName}`}
              onClick={() => onOpen('lineDiscount')}
            />
          )}
          {pending && (
            <IconButton icon={Trash2} label={`Remove ${line.itemName}`} onClick={() => editor.removeLine(line.id)} />
          )}
        </div>
      </div>
    </li>
  )
}
