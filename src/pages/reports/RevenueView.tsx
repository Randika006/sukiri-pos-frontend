import { Download, Printer } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { getRevenueCsv } from '@/api/reports'
import { toApiError } from '@/api/errors'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { DayPicker } from '@/components/report/DayPicker'
import { Button } from '@/components/ui/button'
import { useRevenueReport } from '@/hooks/useReports'
import { addDays } from '@/lib/date'
import { downloadText } from '@/lib/download'
import { cn } from '@/lib/utils'
import type { ReportPeriod } from '@/types/report'
import { RevenueReportDetails } from './RevenueReportDetails'

const periods: Record<ReportPeriod, string> = { DAY: 'Day', WEEK: 'Week', MONTH: 'Month' }

type RevenueViewProps = { date: string; onDateChange: (date: string) => void }

export function RevenueView({ date, onDateChange }: RevenueViewProps) {
  const [period, setPeriod] = useState<ReportPeriod>('DAY')
  const [exporting, setExporting] = useState(false)
  const { data: report, isPending, isError, error, refetch, isPlaceholderData } = useRevenueReport(period, date)
  const current = isError || isPlaceholderData ? undefined : report

  async function exportCsv() {
    setExporting(true)
    try {
      const csv = await getRevenueCsv(period, date)
      downloadText(`revenue-${period.toLowerCase()}-${current?.from ?? date}.csv`, 'text/csv', csv)
    } catch (failure) {
      toast.error(`The report was not exported. ${toApiError(failure).message}`)
    } finally {
      setExporting(false)
    }
  }

  return (
    <section aria-label="Revenue" className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <div role="group" aria-label="Period" className="flex gap-1">
          {(Object.keys(periods) as ReportPeriod[]).map((choice) => (
            <Button
              key={choice}
              variant={choice === period ? 'default' : 'outline'}
              aria-pressed={choice === period}
              onClick={() => setPeriod(choice)}
            >
              {periods[choice]}
            </Button>
          ))}
        </div>
        <DayPicker
          date={date}
          onChange={onDateChange}
          step={periods[period].toLowerCase()}
          previous={current && addDays(current.from, -1)}
          next={current && !current.toDate ? addDays(current.to, 1) : undefined}
        />
        <div className="flex gap-2 sm:ml-auto">
          <Button variant="outline" disabled={!current} onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            Print
          </Button>
          <Button variant="outline" disabled={!current || exporting} onClick={exportCsv}>
            <Download aria-hidden="true" />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </Button>
        </div>
      </div>
      {isPending && <ListLoading label="Loading the report…" />}
      {isError && <LoadError error={error} onRetry={() => refetch()} />}
      {report && !isError && (
        <div aria-busy={isPlaceholderData} className={cn('transition-opacity', isPlaceholderData && 'opacity-60')}>
          <RevenueReportDetails report={report} />
        </div>
      )}
    </section>
  )
}
