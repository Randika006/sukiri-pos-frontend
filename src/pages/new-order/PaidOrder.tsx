import { CircleCheck, CircleX } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Money } from '@/components/common/Money'
import { BillSection } from '@/components/order/BillSection'
import { KitchenTickets } from '@/components/order/KitchenTickets'
import { TaxInvoiceSection } from '@/components/order/TaxInvoiceSection'
import { VoidDialog } from '@/components/order/VoidDialog'
import { VoidOrder } from '@/components/order/VoidOrder'
import { useBill } from '@/hooks/useBills'
import { formatOrderNumber } from '@/lib/order'
import { wasPaidHere } from '@/lib/paid-here'
import { isZero } from '@/lib/quantity'
import type { Order } from '@/types/order'

/** What the cashier needs right after a payment or a void: the cash to hand over, and whether the bill printed */
type PaidOrderProps = {
  order: Order
  next: ReactNode
  /** It was still open on this screen a moment ago */
  wasOpen: boolean
}

export function PaidOrder({ order, next, wasOpen }: PaidOrderProps) {
  const paidHere = wasPaidHere(order.id)
  const elsewhere = wasOpen && !paidHere
  const bill = useBill(order.id).data
  const [voiding, setVoiding] = useState(false)
  const voided = order.status === 'VOIDED'
  const change = voided ? undefined : bill?.payment?.changeGiven
  const Icon = voided ? CircleX : CircleCheck

  return (
    <section className="max-w-md space-y-6">
      <div className="space-y-2">
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <Icon aria-hidden="true" className={voided ? 'size-7 text-destructive' : 'size-7 text-primary'} />
          Order {formatOrderNumber(order.id)} {voided ? 'was voided' : 'is paid'}
        </h1>
        <p className="text-muted-foreground">
          Total <Money amount={order.total} />
        </p>
      </div>
      {change && !isZero(change) && (
        <p className="flex items-baseline justify-between gap-4 rounded-xl bg-primary/10 p-4 text-lg font-semibold">
          {paidHere ? 'Change to give' : 'Change already given'} <Money amount={change} className="text-3xl" />
        </p>
      )}
      {elsewhere && !voided && bill?.payment && (
        <p role="status" className="rounded-xl bg-warning p-4 text-warning-foreground">
          This order was just paid on another till, by {bill.payment.receivedBy}. Do not take another payment or give change
          again.
        </p>
      )}
      {bill?.refund && (
        <p className="flex items-baseline justify-between gap-4 rounded-xl bg-primary/10 p-4 text-lg font-semibold">
          {bill.refund.method === 'CASH' ? 'Give back in cash' : 'Refund on the card'}{' '}
          <Money amount={bill.refund.amount} className="text-3xl" />
        </p>
      )}
      <BillSection orderId={order.id} />
      {/* Takeaway may have been sent only now, so the cashier must see whether the ticket printed. */}
      {order.orderType === 'TAKEAWAY' && <KitchenTickets orderId={order.id} />}
      <TaxInvoiceSection order={order} />
      <div className="flex flex-wrap items-center gap-2">
        {next}
        <VoidOrder order={order} onVoid={() => setVoiding(true)} />
      </div>
      {voiding && bill?.payment && (
        <VoidDialog orderId={order.id} payment={bill.payment} onClose={() => setVoiding(false)} />
      )}
    </section>
  )
}
