import { useState } from 'react'
import { AppDialog } from '@/components/common/AppDialog'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { BillSection } from '@/components/order/BillSection'
import { KitchenTickets } from '@/components/order/KitchenTickets'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { OrderTotals } from '@/components/order/OrderTotals'
import { TaxInvoiceSection } from '@/components/order/TaxInvoiceSection'
import { VoidDialog } from '@/components/order/VoidDialog'
import { VoidOrder } from '@/components/order/VoidOrder'
import { useBill } from '@/hooks/useBills'
import { useOrder } from '@/hooks/useOrders'
import { formatDateTime } from '@/lib/date'
import { formatOrderNumber, orderPlace } from '@/lib/order'
import { cn } from '@/lib/utils'
import type { Payment } from '@/types/bill'

/** Shows one order. The only change it offers is a void. */
export function OrderDialog({ orderId, onClose }: { orderId: number; onClose: () => void }) {
  const { data: order, isLoadingError, error, refetch } = useOrder(orderId)
  const [voiding, setVoiding] = useState<Payment>()
  const payment = useBill(orderId).data?.payment

  if (voiding) {
    return <VoidDialog orderId={orderId} payment={voiding} onClose={() => setVoiding(undefined)} />
  }

  return (
    <AppDialog
      title={`Order ${formatOrderNumber(orderId)}`}
      description={
        order ? `${orderPlace(order)}. ${formatDateTime(order.createdAt)}, by ${order.createdBy}.` : 'Order details'
      }
      onClose={onClose}
    >
      {isLoadingError ? (
        <LoadError error={error} onRetry={() => refetch()} />
      ) : !order ? (
        <ListLoading label="Loading the order…" rows={3} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <span>{order.customer?.name ?? 'Walk-in'}</span>
          </div>
          {order.cancelReason && <p className="text-muted-foreground">Reason: {order.cancelReason}</p>}
          <ul className="divide-y border-y">
            {order.lines.map((line) => (
              <li key={line.id} className="flex justify-between gap-4 py-2">
                <div className={cn('min-w-0', line.status === 'CANCELLED' && 'text-muted-foreground line-through')}>
                  <p className="font-medium wrap-anywhere">
                    {line.quantity} × {line.itemName}
                  </p>
                  {line.notes && <p className="wrap-anywhere text-muted-foreground">{line.notes}</p>}
                  {line.discount && (
                    <p className="text-muted-foreground">
                      Discount <Money amount={line.discount.amount} />
                    </p>
                  )}
                </div>
                <Money
                  amount={line.lineTotal}
                  className={line.status === 'CANCELLED' ? 'text-muted-foreground line-through' : undefined}
                />
              </li>
            ))}
          </ul>
          <OrderTotals order={order} />
          <BillSection orderId={order.id} />
          <TaxInvoiceSection order={order} />
          <KitchenTickets orderId={order.id} />
          <VoidOrder order={order} onVoid={() => setVoiding(payment ?? undefined)} />
        </div>
      )}
    </AppDialog>
  )
}
