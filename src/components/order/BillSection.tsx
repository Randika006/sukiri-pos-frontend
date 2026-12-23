import { LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { PrintRow } from '@/components/common/PrintRow'
import { useBill, usePrintBill } from '@/hooks/useBills'
import { formatDateTime } from '@/lib/date'
import { formatOrderNumber } from '@/lib/order'
import type { Payment, Refund } from '@/types/bill'

/** How an order was paid, and its bill. Shows nothing until there is a bill. */
export function BillSection({ orderId }: { orderId: number }) {
  const bill = useBill(orderId)
  const printBill = usePrintBill(orderId)

  if (bill.isLoadingError) {
    return <LoadError error={bill.error} onRetry={() => bill.refetch()} />
  }
  if (!bill.data) {
    return null
  }
  const { number, outdated, lastPrint, payment, refund } = bill.data
  return (
    <section aria-label="Bill" className="space-y-2">
      <h2 className="font-semibold">Bill</h2>
      {payment && <PaymentDetails payment={payment} />}
      {refund && <RefundDetails refund={refund} />}
      <PrintRow
        title={`Bill ${formatOrderNumber(number)}`}
        name={`bill ${formatOrderNumber(number)}`}
        place="at the bill printer"
        job={lastPrint}
        onReprint={() => printBill.mutateAsync()}
      />
      {outdated && <p className="text-sm">The order changed after this bill was printed. Print it again.</p>}
    </section>
  )
}

function PaymentDetails({ payment }: { payment: Payment }) {
  return (
    <div className="space-y-1 text-sm">
      <p>
        {payment.method === 'CASH' ? 'Paid in cash' : 'Paid by card'}, {formatDateTime(payment.paidAt)}, taken by{' '}
        {payment.receivedBy}
      </p>
      {payment.cashReceived !== null && payment.changeGiven !== null && (
        <p className="text-muted-foreground">
          Received <Money amount={payment.cashReceived} />, change <Money amount={payment.changeGiven} />
        </p>
      )}
      {payment.cardReference && <p className="text-muted-foreground">Card reference: {payment.cardReference}</p>}
    </div>
  )
}

function RefundDetails({ refund }: { refund: Refund }) {
  return (
    <div className="space-y-1 rounded-lg bg-muted p-3 text-sm">
      <p className="font-medium">
        Voided. Refund due: <Money amount={refund.amount} /> {refund.method === 'CASH' ? 'in cash' : 'on the card'}
      </p>
      <p className="text-muted-foreground">
        {formatDateTime(refund.voidedAt)}, by {refund.voidedBy}, approved by {refund.approvedBy}
      </p>
      <p className="wrap-anywhere">Reason: {refund.reason}</p>
    </div>
  )
}
