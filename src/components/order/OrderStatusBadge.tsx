import { Badge } from '@/components/ui/badge'
import { orderStatusNames } from '@/lib/order'
import type { OrderStatus } from '@/types/order'

const variants = {
  DRAFT: 'warning',
  SENT: 'default',
  PAID: 'secondary',
  CANCELLED: 'outline',
  VOIDED: 'destructive',
} as const

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge variant={variants[status]}>{orderStatusNames[status]}</Badge>
}
