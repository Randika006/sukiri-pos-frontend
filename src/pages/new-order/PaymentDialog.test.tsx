import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { beforeEach, describe, expect, it } from 'vitest'
import type { NewPayment } from '@/api/bills'
import { markPaidHere } from '@/lib/paid-here'
import { openApp } from '@/test/openApp'
import { fakeServer, pageOf, problem, session, testItem, testLine, testOrder, testSettings, testUser } from '@/test/server'
import type { Bill } from '@/types/bill'
import type { Order } from '@/types/order'

const sent = testOrder({ status: 'SENT', tableRef: '5', total: '4555.98', lines: [testLine({ status: 'SENT' })] })

const bill = (heading: string, changes: Partial<Bill> = {}): Bill => ({
  number: 118,
  outdated: false,
  lastPrint: { id: 1, status: 'PRINTED', heading, error: null, content: `${heading}\n` },
  payment: null,
  refund: null,
  ...changes,
})

function billingServer(shift: object | null = { id: 3, status: 'OPEN', overdue: false }) {
  let order: Order = sent
  let current: Bill | null = null
  const payments: NewPayment[] = []
  const server = fakeServer({
    'POST /auth/refresh': () => session(testUser({ role: 'CASHIER' })),
    'GET /settings': () => ({ status: 200, data: testSettings() }),
    'GET /categories': () => ({ status: 200, data: [] }),
    'GET /items': () => ({ status: 200, data: pageOf([testItem()]) }),
    'GET /orders/123': () => ({ status: 200, data: order }),
    'GET /orders/123/kots': () => ({ status: 200, data: [] }),
    'GET /orders/123/bill': () => (current ? { status: 200, data: current } : { status: 204, data: '' }),
    'GET /orders/123/tax-invoice': () => ({ status: 204, data: '' }),
    'GET /shifts/current': () => (shift ? { status: 200, data: shift } : { status: 204, data: '' }),
    'POST /orders/123/bill/print': () => {
      current = bill('UNPAID')
      return { status: 200, data: current }
    },
    'POST /orders/123/payment': ({ body }) => {
      const payment = body as NewPayment
      payments.push(payment)
      const cash = payment.method === 'CASH'
      order = { ...sent, status: 'PAID' }
      current = bill('PAID', {
        payment: {
          method: payment.method,
          amount: '4555.98',
          cashReceived: cash ? '5000.00' : null,
          changeGiven: cash ? '444.02' : null,
          cardReference: payment.cardReference ?? null,
          receivedBy: 'Nimal',
          paidAt: '2026-12-23T15:00:00Z',
        },
      })
      return { status: 200, data: order }
    },
  })
  return { ...server, payments }
}

const tap = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))

// Remembered for the whole tab
beforeEach(() => markPaidHere(123, false))

describe('Bill and payment', () => {
  it('prints the bill before payment', async () => {
    const { calls } = billingServer()
    openApp('/new-order?order=123')

    await userEvent.dblClick(await screen.findByRole('button', { name: 'Print bill' }))
    expect(await screen.findByText('The bill was sent to the printer.')).toBeInTheDocument()
    expect(calls.filter((call) => call.endsWith('/bill/print'))).toHaveLength(1)
    expect(await screen.findByText('Bill 000118')).toBeInTheDocument()
    await tap('Preview bill 000118')
    expect(within(await screen.findByRole('dialog')).getByText('UNPAID')).toBeInTheDocument()
  })

  it('previews the bill without printing it', async () => {
    const { calls, handlers } = billingServer()
    handlers['GET /orders/123/bill/preview'] = () => ({ status: 200, data: { content: 'Bill: (not printed yet)\n' } })
    openApp('/new-order?order=123')

    await tap('Preview the bill')
    expect(await within(await screen.findByRole('dialog', { name: 'Bill' })).findByText(/not printed yet/)).toBeInTheDocument()
    expect(calls).not.toContain('POST /orders/123/bill/print')
  })

  it('takes cash and shows the change to give', async () => {
    const { payments } = billingServer()
    openApp('/new-order?order=123')

    await tap('Take payment')
    const dialog = within(await screen.findByRole('dialog', { name: 'Pay order 000123' }))
    const received = await dialog.findByLabelText('Cash received')
    expect(received).toHaveFocus()
    await userEvent.type(received, '4000')
    await userEvent.click(dialog.getByRole('button', { name: 'Take payment' }))
    expect(await dialog.findByText('This is less than the total.')).toBeInTheDocument()
    expect(dialog.queryByText('Change')).not.toBeInTheDocument()
    await userEvent.click(dialog.getByRole('button', { name: 'Rs. 5,000' }))
    expect(dialog.getByText('Change')).toHaveTextContent('Rs. 444.02')
    await userEvent.click(dialog.getByRole('button', { name: 'Take payment' }))

    expect(await screen.findByRole('heading', { name: 'Order 000123 is paid' })).toBeInTheDocument()
    expect(await screen.findByText('Change to give')).toHaveTextContent('Rs. 444.02')
    expect(payments).toEqual([
      { requestKey: expect.any(String), method: 'CASH', expectedTotal: '4555.98', cashReceived: '5000.00' },
    ])
  })

  it('takes a card, and never its number', async () => {
    const { payments } = billingServer()
    openApp('/new-order?order=123')

    await tap('Take payment')
    await tap('Card')
    const reference = screen.getByLabelText('Reference (optional)')
    await userEvent.type(reference, '4111 1111 1111 1111')
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.click(dialog.getByRole('button', { name: 'Take payment' }))
    expect(await dialog.findByText(/never the card number/)).toBeInTheDocument()
    expect(payments).toHaveLength(0)
    await userEvent.clear(reference)
    await userEvent.type(reference, 'Slip 001234')
    await userEvent.click(dialog.getByRole('button', { name: 'Take payment' }))

    expect(await screen.findByText('Card reference: Slip 001234')).toBeInTheDocument()
    expect(screen.queryByText('Change to give')).not.toBeInTheDocument()
    expect(payments[0]).not.toHaveProperty('cashReceived')
  })

  it('asks for a shift first', async () => {
    billingServer(null)
    openApp('/new-order?order=123')

    await tap('Take payment')
    expect(await screen.findByText(/Open a shift before you take a payment/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to Shift' })).toHaveAttribute('href', '/shift')
  })

  it('takes a payment once after a lost connection', async () => {
    const { handlers } = billingServer()
    const working = handlers['POST /orders/123/payment']
    const keys: string[] = []
    handlers['POST /orders/123/payment'] = (request) => {
      keys.push((request.body as NewPayment).requestKey)
      if (keys.length === 1) {
        throw new AxiosError('Network Error', 'ERR_NETWORK')
      }
      return working(request)
    }
    openApp('/new-order?order=123')

    await tap('Take payment')
    await tap('Exact amount')
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.click(dialog.getByRole('button', { name: 'Take payment' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('counted only once')
    expect(dialog.getByLabelText('Cash received')).toBeDisabled()
    await userEvent.click(dialog.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Order 000123 is paid' })).toBeInTheDocument()
    expect(keys[1]).toBe(keys[0])
  })

  it('keeps the payment and its key when the whole connection is lost', async () => {
    const { calls, handlers } = billingServer()
    const working = handlers['POST /orders/123/payment']
    const loading = handlers['GET /shifts/current']
    const keys: string[] = []
    const lost = () => {
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }
    handlers['POST /orders/123/payment'] = (request) => {
      keys.push((request.body as NewPayment).requestKey)
      return keys.length === 1 ? lost() : working(request)
    }
    openApp('/new-order?order=123')

    await tap('Take payment')
    await tap('Exact amount')
    const dialog = within(screen.getByRole('dialog'))
    handlers['GET /shifts/current'] = lost
    await userEvent.click(dialog.getByRole('button', { name: 'Take payment' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('counted only once')
    const before = calls.length
    fireEvent(window, new Event('visibilitychange'))
    await waitFor(() => expect(calls.slice(before)).toContain('GET /shifts/current'))
    await new Promise((resolve) => setTimeout(resolve, 50))
    handlers['GET /shifts/current'] = loading
    await userEvent.click(dialog.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Order 000123 is paid' })).toBeInTheDocument()
    expect(keys[1]).toBe(keys[0])
  })

  it('says when another till changed the order', async () => {
    const { handlers } = billingServer()
    handlers['POST /orders/123/payment'] = () =>
      problem(409, 'TOTAL_CHANGED', 'The order was changed on another till. Check the new total, then take the payment.')
    openApp('/new-order?order=123')

    await tap('Take payment')
    await tap('Exact amount')
    const dialog = within(screen.getByRole('dialog'))
    await userEvent.click(dialog.getByRole('button', { name: 'Take payment' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('changed on another till')
  })

  it('does not bill what the kitchen does not have yet', async () => {
    const { handlers } = billingServer()
    handlers['GET /orders/123'] = () => ({
      status: 200,
      data: { ...sent, lines: [testLine({ status: 'SENT' }), testLine({ id: 2 })] },
    })
    openApp('/new-order?order=123')

    expect(await screen.findByRole('button', { name: 'Send 1 more to kitchen' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Take payment' })).not.toBeInTheDocument()
  })

  describe('for takeaway', () => {
    const draft = testOrder({ orderType: 'TAKEAWAY', tableRef: null, total: '4555.98' })
    const ticket = {
      id: 57,
      type: 'NEW',
      lastPrint: { id: 2, status: 'FAILED', heading: null, error: 'The kitchen printer is off.', content: 'KOT\n' },
    }

    it('pays and sends in one step, and shows whether the ticket printed', async () => {
      const { calls, handlers, payments } = billingServer()
      const paying = handlers['POST /orders/123/payment']
      handlers['GET /orders/123'] = () => ({ status: 200, data: draft })
      handlers['POST /orders/123/payment'] = (request) => {
        void paying(request)
        const paid = { ...draft, status: 'PAID', lines: [testLine({ status: 'SENT' })] }
        handlers['GET /orders/123'] = () => ({ status: 200, data: paid })
        handlers['GET /orders/123/kots'] = () => ({ status: 200, data: [ticket] })
        return { status: 200, data: paid }
      }
      openApp('/new-order?order=123')

      expect(await screen.findByRole('button', { name: 'Send to kitchen' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Take payment' })).not.toBeInTheDocument()
      await tap('Pay and send')
      const dialog = within(await screen.findByRole('dialog', { name: 'Pay and send order 000123' }))
      await userEvent.click(await dialog.findByRole('button', { name: 'Rs. 5,000' }))
      await userEvent.click(dialog.getByRole('button', { name: 'Pay and send' }))

      expect(await screen.findByRole('heading', { name: 'Order 000123 is paid' })).toBeInTheDocument()
      expect(await screen.findByText('Change to give')).toHaveTextContent('Rs. 444.02')
      const tickets = within(await screen.findByRole('region', { name: 'Kitchen tickets' }))
      expect(tickets.getByText(/The kitchen printer is off/)).toBeInTheDocument()
      expect(payments[0]).toMatchObject({ expectedTotal: '4555.98', sendToKitchen: true })
      expect(calls).not.toContain('POST /orders/123/kots')
    })

    it('says that no payment was taken when stock is short', async () => {
      const { handlers } = billingServer()
      handlers['GET /orders/123'] = () => ({ status: 200, data: draft })
      handlers['POST /orders/123/payment'] = () =>
        problem(409, 'INSUFFICIENT_STOCK', 'Not enough stock. Chicken: 200 g left, 300 g needed.', {
          shortages: [{ ingredient: 'Chicken', items: ['Chicken Kottu'] }],
        })
      openApp('/new-order?order=123')

      await tap('Pay and send')
      await tap('Exact amount')
      const dialog = within(screen.getByRole('dialog'))
      await userEvent.click(dialog.getByRole('button', { name: 'Pay and send' }))
      expect(await dialog.findByRole('alert')).toHaveTextContent(
        'Needed for: Chicken Kottu. No payment was taken, and nothing was sent.',
      )
    })

    it('is not offered for dine-in', async () => {
      const { handlers } = billingServer()
      handlers['GET /orders/123'] = () => ({ status: 200, data: testOrder({ tableRef: '5' }) })
      openApp('/new-order?order=123')

      expect(await screen.findByRole('button', { name: 'Send to kitchen' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Pay and send' })).not.toBeInTheDocument()
    })
  })

  it('says so when another till took the payment', async () => {
    const { handlers } = billingServer()
    openApp('/new-order?order=123')
    await screen.findByRole('button', { name: 'Take payment' })
    // On another till
    void handlers['POST /orders/123/payment']({ body: { method: 'CASH' }, params: {} })
    fireEvent(window, new Event('visibilitychange'))

    expect(await screen.findByText(/just paid on another till, by Nimal/)).toBeInTheDocument()
    expect(screen.getByText('Change already given')).toBeInTheDocument()
    expect(screen.queryByText('Change to give')).not.toBeInTheDocument()
  })
})
