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
    await userEvent.type(screen.getByLabelText('Reason'), 'ගෑස්')
    expect(await screen.findByText(/Use English letters/)).toBeInTheDocument()
    await userEvent.clear(screen.getByLabelText('Reason'))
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
    const confirm = within(await screen.findByRole('alertdialog', { name: 'Save a count of Rs. 9,000.00?' }))
    expect(sent).toHaveLength(0)
    await userEvent.click(confirm.getByRole('button', { name: 'Save count' }))

    const difference = within(await screen.findByRole('dialog', { name: 'The count does not match' }))
    expect(difference.getByLabelText('Shift figures')).toHaveTextContent('Expected cashRs. 9,055.98')
    // The button that had the focus is gone. The keyboard must stay in the dialog, not go to the page behind it.
    await waitFor(() => expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement))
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

  it('saves the count only with Save count, never with Enter', async () => {
    const { calls } = shiftServer(testShift())
    openApp('/shift')

    await tap('Count and close')
    const count = within(await screen.findByRole('dialog', { name: 'Count the drawer of Nimal' }))
    await userEvent.type(count.getByLabelText('Rs. 5,000'), '2{Enter}')
    expect(count.getByLabelText('Rs. 2,000')).toHaveFocus()
    await userEvent.type(count.getByLabelText('Rs. 1'), '3{Enter}')
    expect(count.getByLabelText('Counted cash')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(count.getByRole('button', { name: 'Save count' })).toHaveFocus()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    // The question starts on the safe answer, so even more Enters save nothing.
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByRole('alertdialog', { name: 'Save a count of Rs. 10,003.00?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Count again' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(count.getByLabelText('Rs. 5,000')).toHaveValue('2')
    expect(calls).not.toContain('POST /shifts/3/close')
  })

  it('keeps the cash dialog and its key when the whole connection is lost', async () => {
    const { handlers, reply } = shiftServer(testShift())
    const loading = handlers['GET /shifts/current']
    const keys: string[] = []
    const lost = () => {
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }
    handlers['POST /shifts/3/movements'] = ({ body }) => {
      keys.push((body as { requestKey: string }).requestKey)
      return keys.length === 1 ? lost() : reply(testShift())
    }
    openApp('/shift')

    await tap('Cash out')
    await userEvent.type(screen.getByLabelText('Amount'), '500')
    await userEvent.type(screen.getByLabelText('Reason'), 'Bought gas')
    handlers['GET /shifts/current'] = lost
    await tap('Record cash out')
    expect(await screen.findByRole('alert')).toHaveTextContent('counted only once')
    handlers['GET /shifts/current'] = loading
    await tap('Try again')

    expect(await screen.findByText('Rs. 500.00 taken out.')).toBeInTheDocument()
    expect(keys[1]).toBe(keys[0])
  })

  it('keeps a dialog open while it saves', async () => {
    const { handlers, reply } = shiftServer(testShift())
    let answer = () => {}
    handlers['POST /shifts/3/movements'] = async () => {
      await new Promise<void>((resolve) => (answer = resolve))
      return reply(testShift())
    }
    openApp('/shift')

    await tap('Cash in')
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Amount'), '500')
    await userEvent.type(screen.getByLabelText('Reason'), 'Change')
    await tap('Record cash in')
    expect(await screen.findByRole('button', { name: 'Saving…' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('dialog', { name: 'Put cash in' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()

    answer()
    expect(await screen.findByText('Rs. 500.00 put in.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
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

  it('does not turn 2.5 notes into 25, and lets a typed total replace the notes', async () => {
    shiftServer(testShift())
    openApp('/shift')

    await tap('Count and close')
    const count = within(await screen.findByRole('dialog', { name: 'Count the drawer of Nimal' }))
    await userEvent.type(count.getByLabelText('Rs. 100'), '2.5')
    expect(count.getByLabelText('Rs. 100')).toHaveValue('2.5')
    expect(count.getByRole('alert')).toHaveTextContent('whole number')
    expect(count.getByLabelText('Counted cash')).toHaveValue('')

    await userEvent.clear(count.getByLabelText('Rs. 100'))
    await userEvent.type(count.getByLabelText('Rs. 100'), '25')
    expect(count.getByLabelText('Counted cash')).toHaveValue('2500.00')
    await userEvent.clear(count.getByLabelText('Counted cash'))
    await userEvent.type(count.getByLabelText('Counted cash'), '2600')
    expect(count.getByLabelText('Rs. 100')).toHaveValue('')
    expect(count.getByLabelText('Counted cash')).toHaveValue('2600')
  })
})
