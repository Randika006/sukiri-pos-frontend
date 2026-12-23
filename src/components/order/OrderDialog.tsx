import { AppDialog } from '@/components/common/AppDialog'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { BillSection } from '@/components/order/BillSection'
import { KitchenTickets } from '@/components/order/KitchenTickets'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { OrderTotals } from '@/components/order/OrderTotals'
import { useOrder } from '@/hooks/useOrders'
import { formatDateTime } from '@/lib/date'
import { formatOrderNumber, orderPlace } from '@/lib/order'
import { cn } from '@/lib/utils'

/** Shows one order without changing it */
export function OrderDialog({ orderId, onClose }: { orderId: number; onClose: () => void }) {
  const { data: order, isError, error, refetch } = useOrder(orderId)

  return (
    <AppDialog
      title={`Order ${formatOrderNumber(orderId)}`}
      description={
        order ? `${orderPlace(order)}. ${formatDateTime(order.createdAt)}, by ${order.createdBy}.` : 'Order details'
      }
      onClose={onClose}
    >
      {isError ? (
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
          <KitchenTickets orderId={order.id} />
        </div>
      )}
    </AppDialog>
  )
}
