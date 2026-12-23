import { Money } from '@/components/common/Money'
import { isZero, plainQuantity } from '@/lib/quantity'
import type { Order } from '@/types/order'

type OrderTotalsProps = {
  order: Order
  /** Left out where the total is shown apart from this */
  withTotal?: boolean
}

/** Lines that are zero are left out, as on the bill (BILL-04). */
export function OrderTotals({ order, withTotal = true }: OrderTotalsProps) {
  const included = [
    order.pricesIncludeServiceCharge && !isZero(order.serviceCharge) && 'service charge',
    order.pricesIncludeVat && !isZero(order.vat) && 'VAT',
  ].filter(Boolean)
  const orderDiscount =
    order.discount?.type === 'PERCENT' ? `Discount (${plainQuantity(order.discount.value)}%)` : 'Discount'
  const rows = [
    { label: 'Subtotal', amount: order.grossSubtotal, show: true },
    { label: 'Item discounts', amount: `-${order.lineDiscountTotal}`, show: !isZero(order.lineDiscountTotal) },
    { label: orderDiscount, amount: `-${order.orderDiscountAmount}`, show: !isZero(order.orderDiscountAmount) },
    {
      label: 'Net subtotal',
      amount: order.netSubtotal,
      show: order.netSubtotal !== order.grossSubtotal,
    },
    {
      label: `Service charge (${plainQuantity(order.serviceChargeRate)}%)`,
      amount: order.serviceCharge,
      show: !isZero(order.serviceCharge),
    },
    { label: `VAT (${plainQuantity(order.vatRate)}%)`, amount: order.vat, show: !isZero(order.vat) },
  ]
  return (
    <div className="space-y-2">
      <dl aria-label="Order totals" className="space-y-1 text-sm">
        {rows
          .filter(({ show }) => show)
          .map(({ label, amount }) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{label}</dt>
              <dd>
                <Money amount={amount} />
              </dd>
            </div>
          ))}
        {withTotal && (
          <div className="flex items-baseline justify-between gap-4 border-t pt-2 text-lg font-semibold">
            <dt>Total</dt>
            <dd>
              <Money amount={order.total} />
            </dd>
          </div>
        )}
      </dl>
      {included.length > 0 && (
        <p className="text-sm text-muted-foreground">Prices include {included.join(' and ')}.</p>
      )}
    </div>
  )
}
