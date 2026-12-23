import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { today } from '@/lib/date'
import { openApp } from '@/test/openApp'
import { fakeServer, pageOf, problem, session, testSettings, testUser } from '@/test/server'
import type { DayEnd, LowStock, RevenueReport } from '@/types/report'

const day = '2026-12-23'

/** The only sale is the order in spec section 9.4. */
const report: RevenueReport = {
  period: 'DAY',
  from: day,
  to: day,
  toDate: true,
  sales: {
    orders: 1,
    grossSales: '3900.00',
    discounts: '390.00',
    revenue: '3510.00',
    averageRevenue: '3510.00',
    foodCost: '1500.00',
    grossProfit: '2010.00',
    marginPercent: '57.26',
  },
  collected: { serviceCharge: '351.00', vat: '694.98', cash: '4555.98', card: '0.00', total: '4555.98' },
  breakdown: [
    { date: day, hour: 9, orders: 1, revenue: '3510.00', foodCost: '1500.00', grossProfit: '2010.00', marginPercent: '57.26' },
    { date: day, hour: 10, orders: 0, revenue: '0.00', foodCost: '0.00', grossProfit: '0.00', marginPercent: null },
  ],
  items: [
    { itemId: 1, name: 'Chicken Kottu', quantity: 2, revenue: '2160.00', foodCost: '900.00', grossProfit: '1260.00', marginPercent: '58.33' },
  ],
  losses: {
    voidedOrders: 1,
    voidedValue: '1770.00',
    voidedFoodCost: '600.00',
    cancelledLines: 2,
    cancelledFoodCost: '900.00',
    totalFoodCost: '1500.00',
  },
  vat: { collected: '694.98', reclaimable: '1000.00', difference: '-305.02' },
  sscl: null,
}

const dayEnd: DayEnd = {
  report,
  openShifts: 1,
  shifts: [
    { id: 1, userName: 'Nimal', status: 'OPEN', overdue: false, openedAt: '2026-12-23T03:00:00Z', closedAt: null, difference: null },
    { id: 2, userName: 'Sunil', status: 'CLOSED', overdue: false, openedAt: '2026-12-23T03:00:00Z', closedAt: '2026-12-23T12:00:00Z', difference: '-55.98' },
  ],
}

const low: LowStock[] = [
  { ingredientId: 1, name: 'Oil', unit: 'MILLILITRE', quantity: '0.000', lowStockLevel: '500.000', shortfall: '500.000' },
  { ingredientId: 2, name: 'Eggs', unit: 'PIECE', quantity: '10.000', lowStockLevel: '10.000', shortfall: '0.000' },
]

function reportServer(role: 'ADMIN' | 'CASHIER' = 'ADMIN') {
  const asked: Record<string, unknown>[] = []
  const server = fakeServer({
    'POST /auth/refresh': () => session(testUser({ role })),
    'GET /reports/low-stock': () => ({ status: 200, data: low }),
    'GET /reports/day-end': () => ({ status: 200, data: dayEnd }),
    'GET /reports/revenue': ({ params }) => {
      asked.push(params)
      return { status: 200, data: { ...report, period: params.period } }
    },
  })
  return { ...server, asked }
}

const tap = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const region = (name: string) => within(screen.getByRole('region', { name }))

beforeEach(() => {
  // Only the date is fixed. Timers stay real, because the screens wait for the server.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T06:30:00Z') })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Revenue report', () => {
  it('shows revenue and profit, with the charges and losses apart', async () => {
    const { asked } = reportServer()
    openApp('/reports')

    expect(await screen.findByRole('heading', { name: /23 Dec 2026/ })).toBeInTheDocument()
    expect(asked).toEqual([{ period: 'DAY', date: today() }])
    expect(screen.getByText('To date')).toBeInTheDocument()
    expect(screen.getAllByText('57.26%').length).toBeGreaterThan(0)
    expect(region('Not included in revenue').getByText('Rs. 351.00')).toBeInTheDocument()
    expect(region('Losses').getByText(/not taken off/)).toBeInTheDocument()
    expect(region('VAT guide').getByText('-Rs. 305.02')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'SSCL guide' })).not.toBeInTheDocument()

    const quietHour = region('Sales by hour').getByRole('row', { name: /10:00/ })
    expect(quietHour).toHaveTextContent('N/A')
    expect(region('Sales by item').getByRole('row', { name: /Chicken Kottu/ })).toHaveTextContent('Rs. 1,260.00')
  })

  it('moves between periods, but not into the future', async () => {
    const { asked, handlers } = reportServer()
    openApp('/reports')
    expect(await screen.findByRole('button', { name: 'Next day' })).toBeDisabled()

    await tap('Week')
    await waitFor(() => expect(asked.at(-1)).toEqual({ period: 'WEEK', date: day }))
    handlers['GET /reports/revenue'] = ({ params }) => {
      asked.push(params)
      return { status: 200, data: { ...report, period: 'WEEK', from: '2026-12-14', to: '2026-12-20', toDate: false } }
    }
    await waitFor(() => expect(screen.getByRole('button', { name: 'Previous week' })).toBeEnabled())
    await tap('Previous week')
    await waitFor(() => expect(asked.at(-1)).toEqual({ period: 'WEEK', date: '2026-12-22' }))
    expect(await screen.findByRole('heading', { name: /14 Dec 2026 to 20 Dec 2026/ })).toBeInTheDocument()

    await tap('Next week')
    await waitFor(() => expect(asked.at(-1)).toEqual({ period: 'WEEK', date: '2026-12-21' }))
  })

  it('shows the SSCL estimate, and N/A without sales', async () => {
    const { handlers } = reportServer()
    const none = { revenue: '0.00', foodCost: '0.00', grossProfit: '0.00', marginPercent: null }
    handlers['GET /reports/revenue'] = () => ({
      status: 200,
      data: {
        ...report,
        sales: { ...report.sales, ...none, orders: 0, averageRevenue: null },
        breakdown: [],
        items: [],
        sscl: { turnover: '3861.00', liableShare: '100.00', rate: '2.50', estimate: '96.53' },
      },
    })
    openApp('/reports')

    expect(await screen.findByText('No paid orders in this period.')).toBeInTheDocument()
    expect(screen.getByText('N/A')).toBeInTheDocument()
    expect(region('SSCL guide').getByText('Rs. 96.53')).toBeInTheDocument()
  })

  it('prints, and exports to CSV', async () => {
    const { handlers } = reportServer()
    handlers['GET /settings'] = () => ({ status: 200, data: testSettings({ businessName: 'Lake View' }) })
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    let saved: Blob | undefined
    URL.createObjectURL = (blob) => {
      saved = blob as Blob
      return 'blob:report'
    }
    URL.revokeObjectURL = () => {}
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    handlers['GET /reports/revenue.csv'] = () => ({ status: 200, data: 'Revenue,3510.00\r\n' })
    openApp('/reports')

    await screen.findByRole('heading', { name: /23 Dec 2026/ })
    expect(await screen.findByText('Lake View revenue report:')).toBeInTheDocument()
    await tap('Print')
    expect(print).toHaveBeenCalledOnce()
    await tap('Export CSV')
    await waitFor(() => expect(click).toHaveBeenCalledOnce())
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe('revenue-day-2026-12-23.csv')
    expect(saved?.size).toBe('Revenue,3510.00\r\n'.length)

    handlers['GET /reports/revenue.csv'] = () => problem(500, 'INTERNAL_ERROR', 'Something went wrong.')
    await tap('Export CSV')
    expect(await screen.findByText('The report was not exported. Something went wrong.')).toBeInTheDocument()
  })
})

describe('Day-end report', () => {
  it('warns about open shifts, and prints', async () => {
    const { handlers } = reportServer()
    const job = { id: 5, status: 'PENDING', heading: null, error: null, content: 'DAY-END (Z) REPORT\n' }
    handlers['POST /reports/day-end/print'] = () => ({ status: 200, data: job })
    handlers['GET /print-jobs/5'] = () => ({ status: 200, data: { ...job, status: 'PRINTED' } })
    openApp('/reports?view=day-end')

    expect(await screen.findByRole('alert')).toHaveTextContent('1 shift is still open.')
    expect(screen.getByRole('row', { name: /Nimal/ })).toHaveTextContent('Still open')
    expect(screen.getByRole('row', { name: /Sunil/ })).toHaveTextContent('Rs. 55.98 short')

    await tap('Print Z report')
    expect(await screen.findByText('Printed')).toBeInTheDocument()
    await tap('Preview Z report')
    expect(await screen.findByText(/DAY-END \(Z\) REPORT/)).toBeInTheDocument()
  })

  it('starts at today, whatever day was chosen elsewhere, and keeps the keyboard where it is', async () => {
    const { handlers } = reportServer()
    const asked: unknown[] = []
    const working = handlers['GET /reports/day-end']
    handlers['GET /reports/day-end'] = (request) => {
      asked.push(request.params.date)
      return working(request)
    }
    openApp('/reports')
    await tap('Previous day')
    expect(screen.getByLabelText('Date')).toHaveValue('2026-12-22')
    await userEvent.click(screen.getByRole('tab', { name: 'Day end' }))

    expect(await screen.findByRole('button', { name: 'Today' })).toBeDisabled()
    expect(screen.getByLabelText('Date')).toHaveValue(today())
    await tap('Previous day')
    expect(screen.getByRole('button', { name: 'Previous day' })).toHaveFocus()
    await waitFor(() => expect(asked).toHaveLength(2))
    await tap('Today')
    expect(screen.getByLabelText('Date')).toHaveValue(today())
  })
})

describe('Low stock report', () => {
  it('is the only report a cashier sees', async () => {
    const { calls } = reportServer('CASHIER')
    openApp('/reports')

    const oil = await screen.findByRole('row', { name: /Oil/ })
    expect(oil).toHaveTextContent('Out of stock')
    expect(oil).toHaveTextContent('500 ml')
    expect(screen.getByRole('row', { name: /Eggs/ })).toHaveTextContent('Low stock')
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(calls).not.toContain('GET /reports/revenue')
  })

  it('is announced on the main screen', async () => {
    const { handlers } = reportServer('CASHIER')
    handlers['GET /settings'] = () => ({ status: 200, data: testSettings() })
    handlers['GET /categories'] = () => ({ status: 200, data: [] })
    handlers['GET /items'] = () => ({ status: 200, data: pageOf([]) })
    openApp('/new-order')

    await userEvent.click(await screen.findByRole('link', { name: '2 ingredients are low' }))
    expect(await screen.findByRole('row', { name: /Eggs/ })).toBeInTheDocument()
  })
})
