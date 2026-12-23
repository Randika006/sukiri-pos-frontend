import { CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Money } from '@/components/common/Money'
import { BillSection } from '@/components/order/BillSection'
import { useBill } from '@/hooks/useBills'
import { formatOrderNumber } from '@/lib/order'
import { isZero } from '@/lib/quantity'
import type { Order } from '@/types/order'

/** What the cashier needs right after a payment: the change to give, and whether the bill printed */
export function PaidOrder({ order, next }: { order: Order; next: ReactNode }) {
  const change = useBill(order.id).data?.payment?.changeGiven

  return (
    <section className="max-w-md space-y-6">
      <div className="space-y-2">
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          <CircleCheck aria-hidden="true" className="size-7 text-primary" />
          Order {formatOrderNumber(order.id)} is paid
        </h1>
        <p className="text-muted-foreground">
          Total <Money amount={order.total} />
        </p>
      </div>
      {change && !isZero(change) && (
        <p className="flex items-baseline justify-between gap-4 rounded-xl bg-primary/10 p-4 text-lg font-semibold">
          Change to give <Money amount={change} className="text-3xl" />
        </p>
      )}
      <BillSection orderId={order.id} />
      {next}
    </section>
  )
}
