import { Printer } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { PrintRow } from '@/components/common/PrintRow'
import { DayPicker } from '@/components/report/DayPicker'
import { Figure, Figures } from '@/components/report/Figures'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useDayEnd, usePrintDayEnd } from '@/hooks/useReports'
import { describeDifference } from '@/lib/cash'
import { addDays, formatDateTime, formatDay, today } from '@/lib/date'
import { negative } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { ShiftSummary } from '@/types/shift'

/** The Z report of one business day, printed on the bill printer */
export function DayEndView() {
  // Always starts at today, so that the report of an old day is not printed by mistake.
  const [date, setDate] = useState(() => today())
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useDayEnd(date)
  const { print, job } = usePrintDayEnd(date)

  function send() {
    print.mutate(date, {
      onError: (failure) => toast.error(`The Z report was not sent to the printer. ${toApiError(failure).message}`),
    })
  }

  return (
    <section aria-label="Day end" className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <DayPicker
          date={date}
          onChange={setDate}
          step="day"
          previous={addDays(date, -1)}
          next={date < today() ? addDays(date, 1) : undefined}
        />
        {!job && (
          <Button className="sm:ml-auto" disabled={!data || isError || isPlaceholderData || print.isPending} onClick={send}>
            <Printer aria-hidden="true" />
            {print.isPending ? 'Sending…' : 'Print Z report'}
          </Button>
        )}
      </div>
      {job && (
        <div className="rounded-xl border bg-card p-4">
          <PrintRow
            title={`Z report of ${formatDay(date)}`}
            name="Z report"
            place="at the bill printer"
            job={job}
            onReprint={() => print.mutateAsync(date)}
          />
        </div>
      )}
      {isPending && <ListLoading label="Loading the day…" />}
      {isError && <LoadError error={error} onRetry={() => refetch()} />}
      {data && !isError && (
        <div
          aria-busy={isPlaceholderData}
          className={cn('space-y-4 transition-opacity', isPlaceholderData && 'opacity-60')}
        >
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold">{formatDay(data.report.from)}</h2>
            {data.report.toDate && <Badge variant="warning">To date</Badge>}
          </div>
          {data.openShifts > 0 && (
            <ErrorMessage>
              {`${data.openShifts === 1 ? '1 shift is' : `${data.openShifts} shifts are`} still open. Close every shift before you print the final Z report.`}
            </ErrorMessage>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            <Figures title="Sales">
              <Figure label="Paid orders">{data.report.sales.orders}</Figure>
              <Figure label="Gross sales" amount={data.report.sales.grossSales} />
              <Figure label="Discounts" amount={negative(data.report.sales.discounts)} />
              <Figure label="Revenue" amount={data.report.sales.revenue} strong />
            </Figures>
            <Figures title="Collected">
              <Figure label="Cash" amount={data.report.collected.cash} />
              <Figure label="Card" amount={data.report.collected.card} />
              <Figure label="Total" amount={data.report.collected.total} strong />
            </Figures>
            <Figures title="Not included in revenue">
              <Figure label="Service charge" amount={data.report.collected.serviceCharge} />
              <Figure label="VAT" amount={data.report.collected.vat} />
            </Figures>
            <Figures title="Voids">
              <Figure label="Voided orders">{data.report.losses.voidedOrders}</Figure>
              <Figure label="Value" amount={data.report.losses.voidedValue} />
            </Figures>
          </div>
          <Shifts shifts={data.shifts} />
        </div>
      )}
    </section>
  )
}

function Shifts({ shifts }: { shifts: ShiftSummary[] }) {
  return (
    <section aria-label="Shifts" className="space-y-2">
      <h3 className="font-semibold">Shifts</h3>
      {shifts.length === 0 ? (
        <p className="text-muted-foreground">No shifts were opened on this day.</p>
      ) : (
        <Table className="fold-rows">
          <TableHeader>
            <TableRow>
              <TableHead>Cashier</TableHead>
              <TableHead>Opened</TableHead>
              <TableHead>Closed</TableHead>
              <TableHead>Difference</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shifts.map(({ id, userName, openedAt, closedAt, difference }) => (
              <TableRow key={id}>
                <TableCell className="py-3 font-medium">{userName}</TableCell>
                <TableCell data-label="Opened">{formatDateTime(openedAt)}</TableCell>
                <TableCell data-label="Closed">{closedAt ? formatDateTime(closedAt) : <Badge variant="warning">Still open</Badge>}</TableCell>
                <TableCell data-label="Difference">{difference && describeDifference(difference)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}
