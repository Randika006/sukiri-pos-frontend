import { Button } from '@/components/ui/button'
import { useBill } from '@/hooks/useBills'
import { isToday } from '@/lib/date'
import type { Order } from '@/types/order'

/** Offered only for a paid order on the day of payment (VOID-01). The server checks the day again. */
export function VoidOrder({ order, onVoid }: { order: Order; onVoid: () => void }) {
  const payment = useBill(order.id).data?.payment

  if (order.status !== 'PAID' || !payment) {
    return null
  }
  return isToday(payment.paidAt) ? (
    <Button variant="destructive" onClick={onVoid}>
      Void order
    </Button>
  ) : (
    <p className="text-sm text-muted-foreground">
      This order can no longer be voided, because it was paid on an earlier day.
    </p>
  )
}
