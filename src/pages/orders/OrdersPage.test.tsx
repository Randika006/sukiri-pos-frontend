import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { openApp } from '@/test/openApp'
import { fakeServer, pageOf, session, testOrder, testSettings, testUser } from '@/test/server'
import type { OrderSummary } from '@/types/order'

function summary(changes: Partial<OrderSummary>): OrderSummary {
  const { id, orderType, tableRef, status, total, createdBy, createdAt } = testOrder()
  return { id, orderType, tableRef, status, total, createdBy, createdAt, customerName: null, overdue: false, ...changes }
}

describe('Orders screen', () => {
  it('shows all orders at first, and marks open ones from an earlier day', async () => {
    const searches: unknown[] = []
    fakeServer({
      'POST /auth/refresh': () => session(testUser({ role: 'CASHIER' })),
      'GET /orders': ({ params }) => {
        searches.push(params)
        return { status: 200, data: pageOf([summary({ tableRef: '5', overdue: true })]) }
      },
    })
    openApp('/orders')

    const row = within(await screen.findByRole('row', { name: /000123/ }))
    expect(row.getByText('Dine-in, table 5')).toBeInTheDocument()
    expect(row.getByText('Walk-in')).toBeInTheDocument()
    expect(row.getByText('From an earlier day')).toBeInTheDocument()
    expect(row.getByRole('link', { name: 'Open order 000123' })).toHaveAttribute('href', '/new-order?order=123')
    expect(searches[0]).toEqual({ page: 0 })
  })

  it('finds an order by its number and shows it', async () => {
    const searches: { number?: string; open?: boolean }[] = []
    fakeServer({
      'POST /auth/refresh': () => session(testUser({ role: 'CASHIER' })),
      'GET /orders': ({ params }) => {
        searches.push(params)
        return { status: 200, data: pageOf(params.number ? [summary({ status: 'CANCELLED' })] : []) }
      },
      'GET /orders/123/kots': () => ({ status: 200, data: [] }),
      'GET /orders/123/bill': () => ({ status: 204, data: '' }),
      'GET /orders/123/tax-invoice': () => ({ status: 204, data: '' }),
      'GET /settings': () => ({ status: 200, data: testSettings() }),
      'GET /orders/123': () => ({
        status: 200,
        data: testOrder({ status: 'CANCELLED', cancelReason: 'Customer left' }),
      }),
    })
    openApp('/orders')

    expect(await screen.findByText('No orders yet')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Order number'), '000x123')
    expect(screen.getByLabelText('Order number')).toHaveValue('000123')
    await userEvent.click(await screen.findByRole('button', { name: 'View order 000123' }))

    const dialog = within(await screen.findByRole('dialog', { name: 'Order 000123' }))
    expect(await dialog.findByText('Reason: Customer left')).toBeInTheDocument()
    expect(dialog.getByText('1 × Chicken Kottu')).toBeInTheDocument()
    expect(searches.at(-1)).toMatchObject({ number: '000123' })
    expect(searches.at(-1)?.open).toBeUndefined()
  })

  it('can show only the open orders', async () => {
    const searches: unknown[] = []
    fakeServer({
      'POST /auth/refresh': () => session(testUser({ role: 'CASHIER' })),
      'GET /orders': ({ params }) => {
        searches.push(params)
        return { status: 200, data: pageOf([]) }
      },
    })
    openApp('/orders')

    expect(await screen.findByText('No orders yet')).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'Open orders')
    expect(await screen.findByText('No open orders')).toBeInTheDocument()
    expect(searches.at(-1)).toMatchObject({ open: true, page: 0 })
  })

  it('filters by status', async () => {
    const searches: unknown[] = []
    fakeServer({
      'POST /auth/refresh': () => session(testUser({ role: 'CASHIER' })),
      'GET /orders': ({ params }) => {
        searches.push(params)
        return { status: 200, data: pageOf([]) }
      },
    })
    openApp('/orders')

    // While a year is typed it is 0002, 0020 and so on, which is no date to search for.
    fireEvent.change(await screen.findByLabelText('Day started'), { target: { value: '0202-12-24' } })
    fireEvent.change(screen.getByLabelText('Day started'), { target: { value: '2026-12-24' } })
    await waitFor(() => expect(searches.at(-1)).toMatchObject({ date: '2026-12-24' }))
    expect(searches).not.toContainEqual(expect.objectContaining({ date: '0202-12-24' }))
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'Paid')
    await waitFor(() => expect(searches.at(-1)).toMatchObject({ status: 'PAID' }))
    expect(await screen.findByText('No orders found')).toBeInTheDocument()
  })

  it('finds the orders of one customer', async () => {
    const searches: Record<string, unknown>[] = []
    const nimal = { id: 7, name: 'Nimal Perera', phone: '+94771234567' }
    fakeServer({
      'POST /auth/refresh': () => session(testUser({ role: 'CASHIER' })),
      'GET /customers': () => ({ status: 200, data: pageOf([nimal]) }),
      'GET /orders': ({ params }) => {
        searches.push(params)
        return { status: 200, data: pageOf(params.customerId ? [summary({ status: 'PAID', customerName: nimal.name })] : []) }
      },
    })
    openApp('/orders')

    await userEvent.click(await screen.findByRole('button', { name: 'Any customer' }))
    expect(screen.queryByRole('button', { name: 'Add new' })).not.toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: /Nimal Perera/ }))
    // Past orders too, not only the open ones
    await waitFor(() => expect(searches.at(-1)).toEqual({ customerId: 7, page: 0 }))
    expect(await screen.findByRole('row', { name: /Nimal Perera/ })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Do not limit to Nimal Perera' }))
    await waitFor(() => expect(searches.at(-1)?.customerId).toBeUndefined())
    expect(screen.getByRole('button', { name: 'Any customer' })).toBeInTheDocument()
  })
})
