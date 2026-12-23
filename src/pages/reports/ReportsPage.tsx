import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCurrentUser } from '@/context/auth-context'
import { today } from '@/lib/date'
import { DayEndView } from './DayEndView'
import { LowStockView } from './LowStockView'
import { RevenueView } from './RevenueView'

const views = { revenue: 'Revenue', 'day-end': 'Day end', 'low-stock': 'Low stock' }

/** The address holds the chosen report, so that other screens can link to it. */
export function ReportsPage() {
  const isAdmin = useCurrentUser().role === 'ADMIN'
  const [params, setParams] = useSearchParams()
  const [date, setDate] = useState(() => today())
  const wanted = params.get('view') ?? ''

  return (
    <section className="max-w-6xl space-y-4">
      <h1 className="text-2xl font-semibold print:hidden">Reports</h1>
      {isAdmin ? (
        <Tabs
          value={wanted in views ? wanted : 'revenue'}
          onValueChange={(view) => setParams({ view }, { replace: true })}
          className="gap-4"
        >
          <TabsList className="print:hidden">
            {Object.entries(views).map(([view, name]) => (
              <TabsTrigger key={view} value={view} className="px-4">
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="revenue">
            <RevenueView date={date} onDateChange={setDate} />
          </TabsContent>
          <TabsContent value="day-end">
            <DayEndView key={date} date={date} onDateChange={setDate} />
          </TabsContent>
          <TabsContent value="low-stock">
            <LowStockView />
          </TabsContent>
        </Tabs>
      ) : (
        <LowStockView />
      )}
    </section>
  )
}
