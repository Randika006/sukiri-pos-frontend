import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import type { OrderVoid } from '@/api/bills'
import { openApp } from '@/test/openApp'
import { fakeServer, pageOf, problem, session, testLine, testOrder, testSettings, testUser } from '@/test/server'
import type { Bill, PaymentMethod } from '@/types/bill'
import type { Order } from '@/types/order'

/** A paid order that can be voided, as the real server keeps it */
function voidServer({ paidAt = new Date().toISOString(), method = 'CASH' as PaymentMethod } = {}) {
  let order: Order = testOrder({ status: 'PAID', total: '1770.00', lines: [testLine({ status: 'SENT' })] })
  let bill: Bill = {
    number: 118,
    outdated: false,
    lastPrint: { id: 1, status: 'PRINTED', heading: 'PAID', error: null, content: 'PAID\n' },
    payment: {
      method,
      amount: '1770.00',
      cashReceived: null,
      changeGiven: null,
      cardReference: null,
      receivedBy: 'Nimal',
      paidAt,
    },
    refund: null,
  }
  const sent: OrderVoid[] = []
  const server = fakeServer({
    'POST /auth/refresh': () => session(testUser({ role: 'CASHIER' })),
    'GET /orders': () => ({ status: 200, data: pageOf([{ ...order, customerName: null, overdue: false }]) }),
    'GET /orders/123': () => ({ status: 200, data: order }),
    'GET /orders/123/kots': () => ({ status: 200, data: [] }),
    'GET /orders/123/tax-invoice': () => ({ status: 204, data: '' }),
    'GET /settings': () => ({ status: 200, data: testSettings() }),
    'GET /orders/123/bill': () => ({ status: 200, data: bill }),
    'POST /orders/123/void': ({ body }) => {
      const request = body as OrderVoid
      sent.push(request)
      if (!request.approval) {
        return problem(403, 'APPROVAL_REQUIRED', 'An admin must approve voiding a paid order.')
      }
      order = { ...order, status: 'VOIDED' }
      bill = {
        ...bill,
        refund: {
          method,
          amount: '1770.00',
          reason: request.reason,
          voidedBy: 'Nimal',
          approvedBy: 'Kamala',
          voidedAt: new Date().toISOString(),
        },
      }
      return { status: 200, data: order }
    },
  })
  return { ...server, sent }
}

const tap = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))

async function approve() {
  const approval = within(await screen.findByRole('dialog', { name: 'Admin approval' }))
  await userEvent.type(approval.getByLabelText('Admin username'), 'kamala')
  await userEvent.type(approval.getByLabelText('Admin password'), 'secret')
  await userEvent.click(approval.getByRole('button', { name: 'Approve' }))
}

describe('Voiding a paid order', () => {
  it('states the effect, needs a reason and approval, then shows what to give back', async () => {
    const { sent } = voidServer()
    openApp('/new-order?order=123')

    await tap('Void order')
    expect(screen.getByText(/give back Rs. 1,770.00 in cash from your drawer.*cannot be undone/)).toBeInTheDocument()
    await tap('Void the order')
    expect(await screen.findByText('Enter the reason.')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Reason'), 'Wrong order')
    await tap('Void the order')
    await approve()

    expect(await screen.findByRole('heading', { name: 'Order 000123 was voided' })).toBeInTheDocument()
    expect(await screen.findByText('Give back in cash')).toHaveTextContent('Rs. 1,770.00')
    expect(screen.getByText(/approved by Kamala/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Void order' })).not.toBeInTheDocument()
    // The same key before and after the approval
    expect(sent.map(({ requestKey }) => requestKey)).toEqual([sent[0].requestKey, sent[0].requestKey])
  })

  it('is also offered in the list of orders', async () => {
    voidServer({ method: 'CARD' })
    openApp('/orders')

    await tap('View order 000123')
    await tap('Void order')
    expect(await screen.findByText(/refund Rs. 1,770.00 on the card terminal/)).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Reason'), 'Wrong order')
    await tap('Void the order')
    await approve()
    const dialog = within(await screen.findByRole('dialog', { name: 'Order 000123' }))
    expect(await dialog.findByText(/Refund due/)).toHaveTextContent('Rs. 1,770.00 on the card')
  })

  it('is not offered on a later day', async () => {
    voidServer({ paidAt: '2026-01-01T06:00:00Z' })
    openApp('/new-order?order=123')

    expect(await screen.findByText(/can no longer be voided/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Void order' })).not.toBeInTheDocument()
  })

  it('refunds once after a lost connection, and shows why it is refused', async () => {
    const { handlers } = voidServer()
    const working = handlers['POST /orders/123/void']
    const keys: string[] = []
    handlers['POST /orders/123/void'] = ({ body }) => {
      keys.push((body as OrderVoid).requestKey)
      if (keys.length === 1) {
        throw new AxiosError('Network Error', 'ERR_NETWORK')
      }
      return problem(409, 'NOT_ENOUGH_CASH', 'Your drawer should not hold enough cash for this refund.')
    }
    openApp('/new-order?order=123')

    await tap('Void order')
    await userEvent.type(screen.getByLabelText('Reason'), 'Wrong order')
    await tap('Void the order')
    expect(await screen.findByRole('alert')).toHaveTextContent('counted only once')
    await tap('Try again')
    expect(await screen.findByText(/should not hold enough cash/)).toBeInTheDocument()
    handlers['POST /orders/123/void'] = working
    await tap('Void the order')
    await approve()
    expect(await screen.findByRole('heading', { name: 'Order 000123 was voided' })).toBeInTheDocument()
    expect(keys[1]).toBe(keys[0])
  })

  it('says that it may be voided when the answer to the approved void was lost', async () => {
    const { handlers, sent } = voidServer()
    const working = handlers['POST /orders/123/void']
    let tries = 0
    handlers['POST /orders/123/void'] = (request) => {
      const { approval } = request.body as OrderVoid
      if (approval && ++tries === 1) {
        // It is voided, but the till never hears of it.
        void working(request)
        throw new AxiosError('Network Error', 'ERR_NETWORK')
      }
      return approval ? problem(403, 'APPROVAL_REJECTED', 'Not approved.') : working(request)
    }
    openApp('/new-order?order=123')

    await tap('Void order')
    await userEvent.type(screen.getByLabelText('Reason'), 'Wrong order')
    await tap('Void the order')
    await approve()
    const approval = within(await screen.findByRole('dialog', { name: 'Admin approval' }))
    expect(await approval.findByRole('alert')).toHaveTextContent('may or may not have been saved')
    // A refusal of the second try says nothing about the first. The password is typed again for each try.
    expect(approval.getByLabelText('Admin password')).toHaveValue('')
    expect(approval.getByLabelText('Admin password')).toHaveFocus()
    await userEvent.type(approval.getByLabelText('Admin password'), 'secret')
    await userEvent.click(approval.getByRole('button', { name: 'Approve' }))
    expect(await approval.findByText('Not approved.')).toBeInTheDocument()
    await userEvent.click(approval.getByRole('button', { name: 'Cancel' }))

    const dialog = within(await screen.findByRole('dialog', { name: 'Void order 000123?' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('may or may not have been saved')
    expect(screen.queryByText(/Nothing was changed/)).not.toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Try again' })).toBeEnabled()
    await userEvent.click(dialog.getByRole('button', { name: 'Keep order' }))
    expect(await screen.findByRole('heading', { name: 'Order 000123 was voided' })).toBeInTheDocument()
    expect(await screen.findByText('Give back in cash')).toHaveTextContent('Rs. 1,770.00')
    expect(new Set(sent.map(({ requestKey }) => requestKey)).size).toBe(1)
  })

  it('asks for an open shift before an admin has to approve', async () => {
    const { handlers, sent } = voidServer()
    handlers['GET /shifts/current'] = () => ({ status: 204, data: '' })
    openApp('/new-order?order=123')

    await tap('Void order')
    expect(await screen.findByText(/Open a shift before you void an order/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to Shift' })).toBeInTheDocument()
    expect(sent).toHaveLength(0)
  })
})
