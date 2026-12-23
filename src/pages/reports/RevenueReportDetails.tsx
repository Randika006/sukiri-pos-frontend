import type { ReactNode } from 'react'
import { Money } from '@/components/common/Money'
import { Figure, Figures } from '@/components/report/Figures'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useSettings } from '@/hooks/useSettings'
import { formatDay, formatWeekday } from '@/lib/date'
import { negative } from '@/lib/money'
import { formatPercent } from '@/lib/percent'
import { toSteps } from '@/lib/quantity'
import type { RevenueReport, Slice } from '@/types/report'

export function RevenueReportDetails({ report }: { report: RevenueReport }) {
  const { period, from, to, toDate, sales, collected, breakdown, items, losses, vat, sscl } = report
  const businessName = useSettings().data?.businessName

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">
          <span className="hidden print:inline">{businessName} revenue report: </span>
          {period === 'DAY' ? formatDay(from) : `${formatDay(from)} to ${formatDay(to)}`}
        </h2>
        {toDate && <Badge variant="warning">To date</Badge>}
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 print:grid-cols-4">
        <Tile label="Revenue" note="Without service charge and VAT">
          <Money amount={sales.revenue} />
        </Tile>
        <Tile label="Gross profit" note="Revenue minus food cost">
          <Money amount={sales.grossProfit} />
        </Tile>
        <Tile label="Profit margin" note="Gross profit as a share of revenue">
          {formatPercent(sales.marginPercent)}
        </Tile>
        <Tile
          label="Paid orders"
          note={sales.averageRevenue ? <>Average <Money amount={sales.averageRevenue} /></> : 'No average yet'}
        >
          {sales.orders}
        </Tile>
      </dl>

      {sales.orders === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
          No paid orders in this period.
        </p>
      ) : (
        <>
          <Breakdown slices={breakdown} />
          <section aria-label="Sales by item" className="space-y-2">
            <h3 className="font-semibold">Sales by item</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Sold</TableHead>
                  <ProfitHeads />
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.itemId}>
                    <TableCell className="min-w-40 font-medium whitespace-normal">{item.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{item.quantity}</TableCell>
                    <TableCell className="text-right">
                      <Money amount={item.revenue} />
                    </TableCell>
                    <ProfitCells {...item} />
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        </>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 print:grid-cols-2">
        <Figures title="Sales">
          <Figure label="Gross sales" amount={sales.grossSales} />
          <Figure label="Discounts" amount={negative(sales.discounts)} />
          <Figure label="Revenue" amount={sales.revenue} strong />
          <Figure label="Food cost" amount={negative(sales.foodCost)} />
          <Figure label="Gross profit" amount={sales.grossProfit} strong />
        </Figures>
        <Figures title="Not included in revenue">
          <Figure label="Service charge" amount={collected.serviceCharge} />
          <Figure label="VAT" amount={collected.vat} />
        </Figures>
        <Figures title="Collected" note="Revenue, service charge and VAT together.">
          <Figure label="Cash" amount={collected.cash} />
          <Figure label="Card" amount={collected.card} />
          <Figure label="Total" amount={collected.total} strong />
        </Figures>
        <Figures title="Losses" note="Shown apart. They are not taken off the gross profit.">
          <Figure label="Voided orders">{losses.voidedOrders}</Figure>
          <Figure label="Value of voided orders" amount={losses.voidedValue} />
          <Figure label="Food cost of voided orders" amount={losses.voidedFoodCost} />
          <Figure label={`Food cost of cancelled items (${losses.cancelledLines})`} amount={losses.cancelledFoodCost} />
          <Figure label="Food lost" amount={losses.totalFoodCost} strong />
        </Figures>
        <Figures title="VAT guide" note="A guide for the accountant, not a tax return.">
          <Figure label="Collected on sales" amount={vat.collected} />
          <Figure label="Reclaimable on deliveries" amount={negative(vat.reclaimable)} />
          <Figure label="Difference" amount={vat.difference} strong />
        </Figures>
        {sscl && (
          <Figures title="SSCL guide" note="An estimate for the accountant. It does not change the profit.">
            <Figure label="Revenue and service charge" amount={sscl.turnover} />
            <Figure label="Share charged">{formatPercent(sscl.liableShare)}</Figure>
            <Figure label="Rate">{formatPercent(sscl.rate)}</Figure>
            <Figure label="Estimate" amount={sscl.estimate} strong />
          </Figures>
        )}
      </div>
    </div>
  )
}

function Tile({ label, note, children }: { label: string; note: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums md:text-2xl">{children}</dd>
      <dd className="text-sm text-muted-foreground">{note}</dd>
    </div>
  )
}

/** One bar for each hour or day, on the same scale, beside its exact figures */
function Breakdown({ slices }: { slices: Slice[] }) {
  const byHour = slices[0]?.hour !== null
  const largest = slices.reduce((most, { revenue }) => {
    const cents = toSteps(revenue, 2)
    return cents > most ? cents : most
  }, 0n)
  const title = byHour ? 'Sales by hour' : 'Sales by day'

  return (
    <section aria-label={title} className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{byHour ? 'Hour' : 'Day'}</TableHead>
            <TableHead className="text-right">Orders</TableHead>
            <TableHead aria-hidden="true" className="w-2/5 min-w-32" />
            <ProfitHeads />
          </TableRow>
        </TableHeader>
        <TableBody>
          {slices.map((slice) => (
            <TableRow key={slice.hour ?? slice.date}>
              <TableCell className="font-medium">
                {slice.hour === null ? formatWeekday(slice.date) : `${String(slice.hour).padStart(2, '0')}:00`}
              </TableCell>
              <TableCell className="text-right tabular-nums">{slice.orders}</TableCell>
              <TableCell aria-hidden="true">
                <div
                  className="h-3 rounded-r-sm bg-primary [print-color-adjust:exact]"
                  style={{ width: `${share(slice.revenue, largest)}%` }}
                />
              </TableCell>
              <TableCell className="text-right">
                <Money amount={slice.revenue} />
              </TableCell>
              <ProfitCells {...slice} />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}

/** Only for the width of a bar, to a tenth of a percent */
function share(revenue: string, largest: bigint): number {
  return largest === 0n ? 0 : Number((toSteps(revenue, 2) * 1000n) / largest) / 10
}

function ProfitHeads() {
  return ['Revenue', 'Food cost', 'Gross profit', 'Margin'].map((title) => (
    <TableHead key={title} className="text-right">
      {title}
    </TableHead>
  ))
}

function ProfitCells({ foodCost, grossProfit, marginPercent }: Pick<Slice, 'foodCost' | 'grossProfit' | 'marginPercent'>) {
  return (
    <>
      <TableCell className="text-right">
        <Money amount={foodCost} />
      </TableCell>
      <TableCell className="text-right">
        <Money amount={grossProfit} />
      </TableCell>
      <TableCell className="text-right tabular-nums">{formatPercent(marginPercent)}</TableCell>
    </>
  )
}
