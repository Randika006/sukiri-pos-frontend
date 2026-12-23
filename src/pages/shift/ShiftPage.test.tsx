import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import { openApp } from '@/test/openApp'
import { fakeServer, pageOf, problem, session, testUser } from '@/test/server'
import type { Shift } from '@/types/shift'

function testShift(changes: Partial<Shift> = {}): Shift {
  return {
    id: 3,
    userName: 'Nimal',
    status: 'OPEN',
    overdue: false,
    openingFloat: '5000.00',
    openedAt: '2026-12-23T03:00:00Z',
    movements: [],
    result: null,
    closedBy: null,
    closedAt: null,
    lastPrint: null,
    ...changes,
  }
}

const shortBy = (countedCash: string, difference: string): Shift['result'] => ({
  cashSales: '4555.98',
  cashIn: '0.00',
  cashOut: '500.00',
  cashRefunds: '0.00',
  expectedCash: '9055.98',
  countedCash,
  difference,
  differenceReason: null,
  cardSales: '0.00',
  cardRefunds: '0.00',
})

const closed: Partial<Shift> = {
  status: 'CLOSED',
  closedBy: 'Nimal',
  closedAt: '2026-12-23T12:00:00Z',
  lastPrint: { id: 9, status: 'PRINTED', heading: null, error: null, content: 'SHIFT REPORT\n' },
}

/** Keeps one shift, as the real server does. */
function shiftServer(first: Shift | null, role: 'ADMIN' | 'CASHIER' = 'CASHIER') {
  let shift = first
  const reply = (next: Shift, status = 200) => {
    shift = next
    return { status, data: next }
  }
  const server = fakeServer({
    'POST /auth/refresh': () => session(testUser({ role })),
    'GET /shifts/current': () =>
      shift && shift.status !== 'CLOSED' ? { status: 200, data: shift } : { status: 204, data: '' },
    'GET /shifts/3': () => ({ status: 200, data: shift }),
  })
  return { ...server, reply }
}

const tap = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))

describe('Shift screen', () => {
  it('opens a shift with the float', async () => {
    const { handlers, reply } = shiftServer(null)
    let sent: unknown
    handlers['POST /shifts'] = ({ body }) => {
      sent = body
      return reply(testShift(), 201)
    }
    openApp('/shift')

    await tap('Open a shift')
    await tap('Open shift')
    expect(await screen.findByText(/Enter the cash in the drawer/)).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Opening float'), '5000')
    await tap('Open shift')

    expect(await screen.findByText('Your shift is open.')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Your shift' })).toHaveTextContent('Rs. 5,000.00')
    expect(sent).toEqual({ openingFloat: '5000' })
  })

  it('records cash taken out, once, even after a lost connection', async () => {
    const { handlers, reply } = shiftServer(testShift())
    const sent: unknown[] = []
    handlers['POST /shifts/3/movements'] = ({ body }) => {
      sent.push(body)
      if (sent.length === 1) {
        throw new AxiosError('Network Error', 'ERR_NETWORK')
      }
      const movement = { id: 1, type: 'OUT' as const, amount: '500.00', reason: 'Bought gas', createdBy: 'Nimal', createdAt: '2026-12-23T05:00:00Z' }
      return reply(testShift({ movements: [movement] }))
    }
    openApp('/shift')

    await tap('Cash out')
    await userEvent.type(screen.getByLabelText('Amount'), '500')
    await tap('Record cash out')
    expect(await screen.findByText('Enter the reason.')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Reason'), 'Bought gas')
    await tap('Record cash out')
    expect(await screen.findByRole('alert')).toHaveTextContent('counted only once')
    expect(screen.getByLabelText('Amount')).toBeDisabled()
    await tap('Try again')

    expect(await screen.findByText('Rs. 500.00 taken out.')).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Bought gas/ })).toHaveTextContent('Out Rs. 500.00')
    expect(sent[1]).toEqual(sent[0])
  })

  it('shows what was expected only after the count, then needs a reason', async () => {
    const { handlers, reply } = shiftServer(testShift())
    const sent: unknown[] = []
    handlers['POST /shifts/3/close'] = ({ body }) => {
      sent.push(body)
      return 'reason' in (body as object)
        ? reply(testShift({ ...closed, result: { ...shortBy('9000.00', '-55.98')!, differenceReason: 'Wrong change' } }))
        : reply(testShift({ status: 'COUNTED', result: shortBy('9000.00', '-55.98') }))
    }
    openApp('/shift')

    await tap('Count and close')
    const count = within(await screen.findByRole('dialog', { name: 'Count the drawer of Nimal' }))
    expect(count.queryByText('Expected cash')).not.toBeInTheDocument()
    await userEvent.type(count.getByLabelText('Rs. 5,000'), '1')
    await userEvent.type(count.getByLabelText('Rs. 1,000'), '4')
    expect(count.getByLabelText('Counted cash')).toHaveValue('9000.00')
    await userEvent.click(count.getByRole('button', { name: 'Save count' }))

    const difference = within(await screen.findByRole('dialog', { name: 'The count does not match' }))
    expect(difference.getByLabelText('Shift figures')).toHaveTextContent('Expected cashRs. 9,055.98')
    expect(difference.getByLabelText('Shift figures')).toHaveTextContent('DifferenceRs. 55.98 short')
    expect(difference.queryByText('Enter the reason.')).not.toBeInTheDocument()
    await userEvent.type(difference.getByLabelText('Reason for the difference'), 'Wrong change')
    await userEvent.click(difference.getByRole('button', { name: 'Close shift' }))

    const result = within(await screen.findByRole('dialog', { name: 'Shift of Nimal' }))
    expect(result.getByText('Reason: Wrong change')).toBeInTheDocument()
    expect(result.getByText('Printed')).toBeInTheDocument()
    await userEvent.click(result.getByRole('button', { name: 'Done' }))
    expect(await screen.findByText('You have no open shift')).toBeInTheDocument()
    expect(sent).toEqual([{ countedCash: '9000.00' }, { reason: 'Wrong change' }])
  })

  it('goes on where closing stopped', async () => {
    shiftServer(testShift({ status: 'COUNTED', overdue: true, result: shortBy('9100.00', '44.02') }))
    openApp('/shift')

    expect(await screen.findByText(/from an earlier day/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cash in' })).not.toBeInTheDocument()
    await tap('Finish closing')
    expect(await screen.findByText('Rs. 44.02 over')).toBeInTheDocument()
  })

  it('lets an admin close the shift of someone else', async () => {
    const { handlers, reply } = shiftServer(null, 'ADMIN')
    const left = testShift({ userName: 'Kamal', overdue: true })
    handlers['GET /shifts/3'] = () => ({ status: 200, data: left })
    handlers['GET /shifts'] = () => ({ status: 200, data: pageOf([{ ...left, difference: null }]) })
    handlers['POST /shifts/3/close'] = () => reply(testShift({ ...closed, userName: 'Kamal' }))
    openApp('/shift')

    expect(await screen.findByRole('row', { name: /Kamal/ })).toHaveTextContent('Still open')
    await tap(/Close the shift of Kamal/)
    expect(await screen.findByRole('dialog', { name: 'Count the drawer of Kamal' })).toBeInTheDocument()
  })

  it('hides the list of all shifts from cashiers, and shows why something is refused', async () => {
    const { calls, handlers } = shiftServer(testShift())
    handlers['POST /shifts/3/movements'] = () =>
      problem(400, 'VALIDATION_FAILED', 'The drawer should not hold this much cash.', {
        errors: [{ field: 'amount', message: 'The drawer should not hold this much cash.' }],
      })
    openApp('/shift')

    await tap('Cash out')
    await userEvent.type(screen.getByLabelText('Amount'), '99999')
    await userEvent.type(screen.getByLabelText('Reason'), 'Test')
    await tap('Record cash out')
    await waitFor(() => expect(screen.getByLabelText('Amount')).toHaveAttribute('aria-invalid', 'true'))
    expect(calls).not.toContain('GET /shifts')
  })
})
