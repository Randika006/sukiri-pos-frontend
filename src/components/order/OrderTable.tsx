import type { ReactNode } from 'react'
import { Money } from '@/components/common/Money'
import { OrderStatusBadge } from '@/components/order/OrderStatusBadge'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/date'
import { formatOrderNumber, orderPlace } from '@/lib/order'
import type { OrderSummary } from '@/types/order'

type OrderTableProps = {
  orders: OrderSummary[]
  /** Left out where every order has the same customer */
  showCustomer?: boolean
  action?: (order: OrderSummary) => ReactNode
}

export function OrderTable({ orders, showCustomer = false, action }: OrderTableProps) {
  return (
    <Table className="fold-rows fold-early">
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead>Started</TableHead>
          {showCustomer && <TableHead>Customer</TableHead>}
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Total</TableHead>
          {action && (
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id}>
            <TableCell className="py-3">
              <span className="font-medium tabular-nums">{formatOrderNumber(order.id)}</span>
              <p className="text-muted-foreground">{orderPlace(order)}</p>
            </TableCell>
            <TableCell data-label="Started">
              {formatDateTime(order.createdAt)}
              <p className="text-muted-foreground">{order.createdBy}</p>
            </TableCell>
            {showCustomer && (
              <TableCell data-label="Customer" className="min-w-32 wrap-anywhere whitespace-normal">{order.customerName ?? 'Walk-in'}</TableCell>
            )}
            <TableCell>
              <div className="flex flex-wrap gap-1">
                <OrderStatusBadge status={order.status} />
                {order.overdue && <Badge variant="critical">From an earlier day</Badge>}
              </div>
            </TableCell>
            <TableCell data-label="Total" className="text-right">
              <Money amount={order.total} />
            </TableCell>
            {action && <TableCell className="text-right">{action(order)}</TableCell>}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
