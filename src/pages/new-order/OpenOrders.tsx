import { Link } from 'react-router'
import { Money } from '@/components/common/Money'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { Badge } from '@/components/ui/badge'
import { useOrders } from '@/hooks/useOrders'
import { formatOrderNumber, orderPlace } from '@/lib/order'

/** Unfinished orders, each one tap away. Hidden when there are none, or when it is not known: a new order comes first. */
export function OpenOrders() {
  const { data } = useOrders({ open: true, page: 0 })

  if (!data?.content.length) {
    return null
  }
  return (
    <section aria-label="Open orders" className="space-y-2">
      <h2 className="font-semibold">Or continue an open order</h2>
      <ul className="divide-y border-y">
        {data.content.map((order) => (
          <li key={order.id}>
            <Link
              to={`/new-order?order=${order.id}`}
              className="flex min-h-14 items-center justify-between gap-3 px-1 py-2 text-sm outline-none hover:bg-muted focus-visible:bg-muted"
            >
              <span className="min-w-0">
                <span className="font-medium wrap-anywhere">{orderPlace(order)}</span>{' '}
                <span className="block text-muted-foreground tabular-nums">{formatOrderNumber(order.id)}</span>
              </span>{' '}
              <span className="flex shrink-0 flex-col items-end gap-1">
                <Money amount={order.total} className="font-medium" />{' '}
                {order.overdue ? (
                  <Badge variant="critical">From an earlier day</Badge>
                ) : (
                  <OrderStatusBadge status={order.status} />
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {data.totalPages > 1 && (
        <Link to="/orders" className="flex min-h-11 items-center text-sm text-primary underline underline-offset-4">
          See all {data.totalElements} open orders
        </Link>
      )}
    </section>
  )
}
