import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { openApp } from '@/test/openApp'
import {
  fakeServer,
  pageOf,
  problem,
  session,
  testItem,
  testLine,
  testOrder,
  testSettings,
  testUser,
} from '@/test/server'
import type { Kot } from '@/types/kot'
import type { Order } from '@/types/order'

const kottu = testItem()
const rice = testItem({ id: 2, name: 'Seafood Fried Rice', categoryId: 2, categoryName: 'Fried Rice', price: '1500.00' })
const soldOut = testItem({ id: 3, name: 'Cheese Kottu', available: false })
const noRecipe = testItem({ id: 4, name: 'Egg Kottu', hasRecipe: false })

/** Keeps one order, as the real server does. It does not work out totals. */
function orderServer(saved?: Order) {
  let order = saved
  const reply = (next: Order, status = 200) => {
    order = next
    return { status, data: next }
  }
  const server = fakeServer({
    'POST /auth/refresh': () => session(testUser({ role: 'CASHIER' })),
    'GET /settings': () => ({ status: 200, data: testSettings() }),
    'GET /categories': () => ({
      status: 200,
      data: ['Kottu', 'Fried Rice', 'Empty'].map((name, i) => ({ id: i + 1, name, sortOrder: i, active: true, version: 0 })),
    }),
    'GET /items': () => ({ status: 200, data: pageOf([kottu, rice, soldOut, noRecipe]) }),
    'GET /orders/123': () => ({ status: 200, data: order }),
    'GET /orders/123/kots': () => ({ status: 200, data: [] }),
    'GET /orders/123/bill': () => ({ status: 204, data: '' }),
    'POST /orders': () => reply(testOrder(), 201),
    'POST /orders/123/lines': ({ body }) => {
      const { itemId } = body as { itemId: number }
      const line = testLine({ id: order!.lines.length + 1, itemId, itemName: itemId === 1 ? kottu.name : rice.name })
      return reply({ ...order!, lines: [...order!.lines, line] })
    },
    'PUT /orders/123/lines/1': ({ body }) =>
      reply({ ...order!, lines: order!.lines.map((line) => (line.id === 1 ? { ...line, ...(body as object) } : line)) }),
  })
  return { ...server, reply, order: () => order! }
}

const tap = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))

describe('New order screen', () => {
  it('shows the menu, and does not sell what cannot be made', async () => {
    orderServer()
    openApp('/new-order')

    expect(await screen.findByRole('button', { name: /Chicken Kottu/ })).toHaveTextContent('Rs. 1,200.00')
    expect(screen.getByRole('button', { name: /Cheese Kottu/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Cheese Kottu/ })).toHaveTextContent('Sold out')
    expect(screen.getByRole('button', { name: /Egg Kottu/ })).toHaveTextContent('No recipe yet')
    expect(screen.queryByRole('button', { name: 'Empty' })).not.toBeInTheDocument()

    await tap('Fried Rice')
    expect(screen.queryByRole('button', { name: /Chicken Kottu/ })).not.toBeInTheDocument()
    await tap('All')
    await userEvent.type(screen.getByLabelText('Search the menu'), 'kottu')
    expect(screen.queryByRole('button', { name: /Seafood/ })).not.toBeInTheDocument()
  })

  it('saves the order with its first item, and shows the totals of the server', async () => {
    const { handlers, reply } = orderServer()
    let sent: unknown
    handlers['POST /orders'] = ({ body }) => {
      sent = body
      return reply(testOrder({ tableRef: '5' }), 201)
    }
    openApp('/new-order')

    await userEvent.type(await screen.findByLabelText('Table'), ' 5 ')
    await tap(/Chicken Kottu/)

    expect(await screen.findByRole('heading', { name: 'Order 000123' })).toBeInTheDocument()
    expect(sent).toEqual({
      requestKey: expect.any(String),
      orderType: 'DINE_IN',
      tableRef: '5',
      customerId: null,
      lines: [{ itemId: 1, quantity: 1 }],
    })
    const totals = screen.getByLabelText('Order totals')
    expect(totals).toHaveTextContent('Service charge (10%)Rs. 120.00')
    expect(totals).toHaveTextContent('VAT (18%)Rs. 237.60')
    expect(screen.getByText('Total')).toHaveTextContent('Rs. 1,557.60')
    expect(totals).not.toHaveTextContent('Discount')
    expect(screen.queryByRole('button', { name: 'Takeaway' })).not.toBeInTheDocument()
    expect(screen.getByText(/To change it, cancel and start/)).toBeInTheDocument()
  })

  it('never loses quick taps', async () => {
    const { calls, order } = orderServer()
    openApp('/new-order')

    const button = await screen.findByRole('button', { name: /Chicken Kottu/ })
    await Promise.all([userEvent.click(button), userEvent.click(button), userEvent.click(button)])
    await tap(/Seafood/)

    await waitFor(() => expect(order().lines).toHaveLength(2))
    expect(order().lines[0].quantity).toBe(3)
    expect(calls.filter((call) => call === 'POST /orders')).toHaveLength(1)
    // The server has the last tap a moment before the screen shows its answer.
    await waitFor(() => expect(screen.getByLabelText('Quantity of Chicken Kottu')).toHaveTextContent('3'))
  })

  /** Every try to save a new order loses its answer, until the test says otherwise. */
  function losesTheFirstOrder(saved: boolean) {
    const server = orderServer()
    const working = server.handlers['POST /orders']
    const requests: { requestKey: string; orderType: string; tableRef: string }[] = []
    server.handlers['POST /orders'] = (request) => {
      const order = request.body as (typeof requests)[number]
      requests.push(order)
      if (requests.length > 1) {
        return server.reply(testOrder({ orderType: order.orderType as Order['orderType'], tableRef: order.tableRef }), 201)
      }
      server.handlers[`GET /orders/by-key/${order.requestKey}`] = () =>
        saved ? { status: 200, data: server.order() } : { status: 204, data: '' }
      if (saved) {
        void working(request)
      }
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }
    server.handlers['PATCH /orders/123'] = ({ body }) =>
      server.reply({ ...server.order(), tableRef: (body as { tableRef: string }).tableRef })
    return { ...server, requests }
  }

  it('goes on with the first order when only its answer was lost', async () => {
    const { order, requests } = losesTheFirstOrder(true)
    openApp('/new-order')

    await tap(/Chicken Kottu/)
    expect(await screen.findByText(/Cannot reach the server/)).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Table'), '7')
    await tap(/Seafood/)

    expect(await screen.findByRole('heading', { name: 'Order 000123' })).toBeInTheDocument()
    await waitFor(() => expect(order().lines.map(({ itemName }) => itemName)).toEqual([kottu.name, rice.name]))
    expect(order().tableRef).toBe('7')
    expect(requests).toHaveLength(1)
  })

  it('starts with what is on screen now when the first order never arrived', async () => {
    const { requests } = losesTheFirstOrder(false)
    openApp('/new-order')

    await userEvent.type(await screen.findByLabelText('Table'), '1')
    await tap(/Chicken Kottu/)
    expect(await screen.findByText(/Cannot reach the server/)).toBeInTheDocument()
    await tap('Takeaway')
    await tap(/Seafood/)

    expect(await screen.findByText('Takeaway.')).toBeInTheDocument()
    expect(requests[1]).toMatchObject({ orderType: 'TAKEAWAY', lines: [{ itemId: 2, quantity: 1 }] })
    // The first one may still arrive late, so it keeps its key and can never become a second order.
    expect(requests[1].requestKey).toBe(requests[0].requestKey)
  })

  it('repeats a tap on the latest order when another till changed the line', async () => {
    const { handlers, order, reply } = orderServer(testOrder())
    const sent: unknown[] = []
    handlers['PUT /orders/123/lines/1'] = ({ body }) => {
      const { quantity, notes, before } = body as { quantity: number; notes: string; before: { quantity: number } }
      sent.push(body)
      return before.quantity === order().lines[0].quantity
        ? reply(testOrder({ lines: [testLine({ quantity, notes })] }))
        : problem(409, 'STALE_DATA', 'Someone else changed this record.')
    }
    openApp('/new-order?order=123')
    const more = await screen.findByRole('button', { name: 'One more Chicken Kottu' })
    // Meanwhile on another till
    reply(testOrder({ lines: [testLine({ quantity: 4, notes: 'No chilli' })] }))
    await userEvent.click(more)

    await waitFor(() => expect(order().lines[0]).toMatchObject({ quantity: 5, notes: 'No chilli' }))
    expect(sent).toHaveLength(2)
    expect(await screen.findByText('Note: No chilli')).toBeInTheDocument()
  })

  it('fails at once without a network, and never sends anything later', async () => {
    const { calls, handlers } = orderServer(testOrder({ tableRef: '5' }))
    openApp('/new-order?order=123')
    await screen.findByRole('button', { name: 'Send to kitchen' })
    handlers['POST /orders/123/kots'] = () => {
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    fireEvent(window, new Event('offline'))
    expect(await screen.findByText(/This till has no network/)).toBeInTheDocument()
    await tap('Send to kitchen')
    expect(await screen.findByText(/Cannot reach the server/)).toBeInTheDocument()

    const tries = calls.filter((call) => call.endsWith('/kots') && call.startsWith('POST')).length
    online.mockRestore()
    fireEvent(window, new Event('online'))
    await waitFor(() => expect(screen.queryByText(/This till has no network/)).not.toBeInTheDocument())
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(calls.filter((call) => call.endsWith('/kots') && call.startsWith('POST'))).toHaveLength(tries)
  })

  it('shows what is being added when saving is slow', async () => {
    const { handlers, reply } = orderServer()
    let answer = () => {}
    handlers['POST /orders'] = async () => {
      await new Promise<void>((resolve) => (answer = resolve))
      return reply(testOrder(), 201)
    }
    openApp('/new-order')
    await tap(/Chicken Kottu/)
    expect(await screen.findByText('Adding 1 × Chicken Kottu…')).toBeInTheDocument()
    expect(screen.queryByText('Tap an item to add it.')).not.toBeInTheDocument()
    answer()
    expect(await screen.findByRole('heading', { name: 'Order 000123' })).toBeInTheDocument()
    expect(screen.queryByText(/^Adding/)).not.toBeInTheDocument()
  })

  it('opens a saved order, adds a kitchen note and changes the quantity', async () => {
    const { order } = orderServer(testOrder())
    openApp('/new-order?order=123')

    await tap('Note for Chicken Kottu')
    await userEvent.type(screen.getByLabelText('Note for the kitchen'), 'සැර අඩු')
    await tap('Save')
    expect(await screen.findByText(/Use English letters/)).toBeInTheDocument()
    await userEvent.clear(screen.getByLabelText('Note for the kitchen'))
    await userEvent.type(screen.getByLabelText('Note for the kitchen'), 'Less spicy')
    await tap('Save')
    expect(await screen.findByText('Note: Less spicy')).toBeInTheDocument()

    await tap('One more Chicken Kottu')
    await waitFor(() => expect(order().lines[0]).toMatchObject({ quantity: 2, notes: 'Less spicy' }))
    // A plain one goes on a line of its own, so the note stays with the right plate.
    await tap(/^Chicken Kottu/)
    await waitFor(() => expect(order().lines).toHaveLength(2))
  })

  it('asks for an admin only when the server says so, and lets a wrong password be corrected', async () => {
    const { handlers, reply } = orderServer(testOrder())
    const sent: { approval?: { password: string } }[] = []
    handlers['PUT /orders/123/discount'] = ({ body }) => {
      const change = body as { approval?: { password: string } }
      sent.push(change)
      if (!change.approval) {
        return problem(403, 'APPROVAL_REQUIRED', 'An admin must approve more than 10.00%.')
      }
      if (change.approval.password === 'wrong') {
        return problem(403, 'APPROVAL_REJECTED', 'Not approved. Check the admin’s username and password.')
      }
      return reply(
        testOrder({
          discount: { type: 'PERCENT', value: '15.00', amount: '180.00', reason: 'Regular', givenBy: 'Nimal', approvedBy: 'Kamala' },
          orderDiscountAmount: '180.00',
          netSubtotal: '1020.00',
        }),
      )
    }
    openApp('/new-order?order=123')

    await tap('Discount')
    expect(await screen.findByText(/up to 10% of the order/)).toBeInTheDocument()
    await tap('Apply discount')
    expect(await screen.findByText('Enter the discount.')).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: 'Discount' }), '15')
    await userEvent.type(screen.getByLabelText('Reason'), 'Regular')
    await tap('Apply discount')

    const approval = within(await screen.findByRole('dialog', { name: 'Admin approval' }))
    expect(approval.getByText(/more than 10.00%/)).toBeInTheDocument()
    await userEvent.type(approval.getByLabelText('Admin username'), 'kamala')
    await userEvent.type(approval.getByLabelText('Admin password'), 'wrong')
    await userEvent.click(approval.getByRole('button', { name: 'Approve' }))
    expect(await approval.findByText(/Not approved/)).toBeInTheDocument()
    await userEvent.clear(approval.getByLabelText('Admin password'))
    await userEvent.type(approval.getByLabelText('Admin password'), 'right')
    await userEvent.click(approval.getByRole('button', { name: 'Approve' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Order totals')).toHaveTextContent('Discount (15%)-Rs. 180.00')
    expect(sent).toHaveLength(3)
    expect(sent[2]).toMatchObject({ type: 'PERCENT', value: '15', reason: 'Regular', approval: { username: 'kamala' } })
  })

  it('changes nothing when no admin approves', async () => {
    const { handlers } = orderServer(testOrder())
    handlers['DELETE /orders/123/lines/1'] = () => problem(403, 'APPROVAL_REQUIRED', 'An admin must approve this.')
    openApp('/new-order?order=123')

    await tap('Remove Chicken Kottu')
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByText(/no admin approved it/)).toBeInTheDocument()
    // Later changes still work.
    await tap('One more Chicken Kottu')
    await waitFor(() => expect(screen.getByLabelText('Quantity of Chicken Kottu')).toHaveTextContent('2'))
  })

  it('finds a customer for the order', async () => {
    const { handlers, reply } = orderServer(testOrder({ tableRef: '5' }))
    const nimal = { id: 7, name: 'Nimal Perera', phone: '+94771234567' }
    handlers['GET /customers'] = () => ({ status: 200, data: pageOf([nimal]) })
    let sent: unknown
    handlers['PATCH /orders/123'] = ({ body }) => {
      sent = body
      return reply(testOrder({ tableRef: '5', customer: nimal }))
    }
    openApp('/new-order?order=123')

    await tap('Walk-in customer')
    await tap(/Nimal Perera/)
    expect(await screen.findByRole('button', { name: 'Nimal Perera, 077 123 4567' })).toBeInTheDocument()
    expect(sent).toEqual({ tableRef: '5', customerId: 7, before: { tableRef: '5', customerId: null } })
  })

  it('cancels a draft after asking', async () => {
    const { handlers, reply } = orderServer(testOrder())
    handlers['POST /orders/123/cancel'] = () => reply(testOrder({ status: 'CANCELLED' }))
    openApp('/new-order?order=123')

    await tap('Cancel order')
    expect(screen.getByText(/no stock was used/)).toBeInTheDocument()
    await tap('Keep order')
    await tap('Cancel order')
    await tap('Cancel the order')
    expect(await screen.findByText(/can no longer be changed/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Start another order' }))
    expect(await screen.findByRole('heading', { name: 'New order' })).toBeInTheDocument()
    expect(await screen.findByText('Tap an item to add it.')).toBeInTheDocument()
  })

  const sentOrder = testOrder({ status: 'SENT', tableRef: '5', lines: [testLine({ status: 'SENT' })] })

  function ticket(status: Kot['lastPrint']['status'], error: string | null = null): Kot {
    return {
      id: 57,
      type: 'NEW',
      createdBy: 'Nimal',
      createdAt: '2026-12-23T14:12:00Z',
      lastPrint: { id: 1, status, heading: null, error, content: 'KITCHEN ORDER TICKET\n1 x Chicken Kottu\n' },
    }
  }

  it('sends the order to the kitchen, waits for the printer and previews the ticket', async () => {
    const { handlers, reply } = orderServer(testOrder({ tableRef: '5' }))
    let tickets: Kot[] = []
    handlers['GET /orders/123/kots'] = () => ({ status: 200, data: tickets })
    handlers['POST /orders/123/kots'] = () => {
      tickets = [ticket('PENDING')]
      return reply(sentOrder)
    }
    openApp('/new-order?order=123')

    await tap('Send to kitchen')
    expect(await screen.findByText('Order 000123 was sent to the kitchen.')).toBeInTheDocument()
    expect(await screen.findByText('Printing…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reprint ticket 0057' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: /Send/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove Chicken Kottu' })).not.toBeInTheDocument()

    tickets = [ticket('PRINTED')]
    expect(await screen.findByText('Printed', undefined, { timeout: 3000 })).toBeInTheDocument()
    await tap('Preview ticket 0057')
    expect(within(await screen.findByRole('dialog', { name: 'Ticket 0057' })).getByText(/1 x Chicken Kottu/)).toBeInTheDocument()
  })

  it('names the items that cannot be made when stock is short', async () => {
    const { handlers } = orderServer(testOrder({ tableRef: '5' }))
    handlers['POST /orders/123/kots'] = () =>
      problem(409, 'INSUFFICIENT_STOCK', 'Not enough stock. Chicken: 200 g left, 300 g needed.', {
        shortages: [{ ingredient: 'Chicken', items: ['Chicken Kottu'] }],
      })
    openApp('/new-order?order=123')

    await tap('Send to kitchen')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Chicken: 200 g left, 300 g needed. Needed for: Chicken Kottu.',
    )
    // Changing the order may solve it, so the message goes.
    await tap('One more Chicken Kottu')
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })

  it('uses the same key when Send is pressed again after a lost connection', async () => {
    const { handlers, reply } = orderServer(testOrder({ tableRef: '5' }))
    const keys: string[] = []
    handlers['POST /orders/123/kots'] = ({ body }) => {
      keys.push((body as { requestKey: string }).requestKey)
      if (keys.length === 1) {
        throw new AxiosError('Network Error', 'ERR_NETWORK')
      }
      return reply(sentOrder)
    }
    openApp('/new-order?order=123')

    await tap('Send to kitchen')
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')
    await tap('Send to kitchen')
    expect(await screen.findByText('Order 000123 was sent to the kitchen.')).toBeInTheDocument()
    expect(keys[1]).toBe(keys[0])
  })

  it('uses a new key for new items after a lost connection, so that the kitchen gets them', async () => {
    const { handlers, order, reply } = orderServer(testOrder({ tableRef: '5' }))
    const keys: string[] = []
    let tickets: Kot[] = []
    handlers['GET /orders/123/kots'] = () => ({ status: 200, data: tickets })
    handlers['POST /orders/123/kots'] = ({ body }) => {
      keys.push((body as { requestKey: string }).requestKey)
      tickets = [ticket('PRINTED')]
      const answer = reply({
        ...order(),
        status: 'SENT',
        lines: order().lines.map((line) => ({ ...line, status: 'SENT' as const })),
      })
      if (keys.length === 1) {
        // The ticket was issued, but the till never hears of it.
        throw new AxiosError('Network Error', 'ERR_NETWORK')
      }
      return answer
    }
    openApp('/new-order?order=123')

    await tap('Send to kitchen')
    expect(await screen.findByText('Sent')).toBeInTheDocument()
    expect(await screen.findByText('First ticket 0057')).toBeInTheDocument()
    await tap(/Seafood/)
    await tap('Send 1 more to kitchen')
    expect(await screen.findByText('Order 000123 was sent to the kitchen.')).toBeInTheDocument()
    expect(keys[1]).not.toBe(keys[0])
  })

  it('says when one of several quick taps was refused', async () => {
    const { handlers, order } = orderServer(testOrder({ lines: [testLine({ itemId: 9, itemName: 'Tea' })] }))
    const adding = handlers['POST /orders/123/lines']
    handlers['POST /orders/123/lines'] = (request) =>
      (request.body as { itemId: number }).itemId === 1
        ? problem(409, 'ITEM_NOT_SELLABLE', 'Chicken Kottu is sold out.')
        : adding(request)
    openApp('/new-order?order=123')

    // Both taps come before the first answer.
    fireEvent.click(await screen.findByRole('button', { name: /^Chicken Kottu/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Seafood/ }))
    await waitFor(() => expect(order().lines).toHaveLength(2))
    expect(await screen.findByText('Chicken Kottu is sold out.')).toBeInTheDocument()
  })

  it('saves the table and then sends when Send is clicked straight after typing it', async () => {
    const { calls, handlers, order, reply } = orderServer(testOrder({ tableRef: '1' }))
    let saved = () => {}
    handlers['PATCH /orders/123'] = async ({ body }) => {
      await new Promise<void>((resolve) => (saved = resolve))
      return reply({ ...order(), tableRef: (body as { tableRef: string }).tableRef })
    }
    handlers['POST /orders/123/kots'] = () => reply({ ...sentOrder, tableRef: order().tableRef })
    openApp('/new-order?order=123')

    const table = await screen.findByLabelText('Table')
    await userEvent.clear(table)
    await userEvent.type(table, '5')
    // Pressing the button leaves the box, which starts saving the table before the button is let go.
    const mouse = userEvent.setup()
    const button = screen.getByRole('button', { name: 'Send to kitchen' })
    await mouse.pointer({ target: button, keys: '[MouseLeft>]' })
    await waitFor(() => expect(calls).toContain('PATCH /orders/123'))
    await mouse.pointer({ target: button, keys: '[/MouseLeft]' })
    expect(await screen.findByRole('button', { name: 'Sending…' })).toBeDisabled()
    expect(calls).not.toContain('POST /orders/123/kots')
    saved()

    expect(await screen.findByText('Order 000123 was sent to the kitchen.')).toBeInTheDocument()
    expect(screen.getByLabelText('Table')).toHaveValue('5')
  })

  it('does not send when the change just before it was not saved', async () => {
    const { calls, handlers } = orderServer(testOrder({ tableRef: '1' }))
    let fail = () => {}
    handlers['PATCH /orders/123'] = async () => {
      await new Promise<void>((resolve) => (fail = resolve))
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }
    openApp('/new-order?order=123')

    const table = await screen.findByLabelText('Table')
    await userEvent.clear(table)
    await userEvent.type(table, '5')
    await tap('Send to kitchen')
    fail()

    expect(await screen.findByRole('alert')).toHaveTextContent('Not sent, because a change before it was not saved.')
    expect(calls).not.toContain('POST /orders/123/kots')
    // The box shows the table that the ticket would have.
    expect(screen.getByLabelText('Table')).toHaveValue('1')
    expect(screen.getByRole('button', { name: 'Send to kitchen' })).toBeEnabled()
  })

  it('does not say that nothing was changed when the answer to an approved change was lost', async () => {
    const { handlers } = orderServer(sentOrder)
    handlers['POST /orders/123/lines/1/cancel'] = ({ body }) => {
      if ((body as { approval?: unknown }).approval) {
        throw new AxiosError('Network Error', 'ERR_NETWORK')
      }
      return problem(403, 'APPROVAL_REQUIRED', 'An admin must approve this.')
    }
    openApp('/new-order?order=123')

    await tap('Cancel Chicken Kottu')
    await userEvent.type(screen.getByLabelText('Reason'), 'Changed their mind')
    await tap('Cancel the item')
    const approval = within(await screen.findByRole('dialog', { name: 'Admin approval' }))
    await userEvent.type(approval.getByLabelText('Admin username'), 'kamala')
    await userEvent.type(approval.getByLabelText('Admin password'), 'secret')
    await userEvent.click(approval.getByRole('button', { name: 'Approve' }))
    expect(await approval.findByRole('alert')).toHaveTextContent('may or may not have been saved')
    await userEvent.click(approval.getByRole('button', { name: 'Cancel' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('may or may not have been saved')
    await waitFor(() => expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement))
    expect(screen.queryByText(/Nothing was changed/)).not.toBeInTheDocument()
  })

  it('keeps the menu on screen when it cannot be loaded again', async () => {
    const { calls, handlers } = orderServer()
    openApp('/new-order')
    await userEvent.type(await screen.findByLabelText('Search the menu'), 'kottu')
    const before = calls.length
    handlers['GET /items'] = () => {
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }
    // Coming back to the window loads the menu again.
    fireEvent(window, new Event('visibilitychange'))
    await waitFor(() => expect(calls.slice(before)).toContain('GET /items'))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.getByLabelText('Search the menu')).toHaveValue('kottu')
  })

  it('says what to do when a ticket was not confirmed', async () => {
    const { calls, handlers } = orderServer(sentOrder)
    let tickets = [ticket('FAILED', 'The kitchen printer is out of paper.')]
    handlers['GET /orders/123/kots'] = () => ({ status: 200, data: tickets })
    handlers['POST /kots/57/reprint'] = () => {
      tickets = [ticket('PRINTED')]
      return { status: 200, data: tickets[0].lastPrint }
    }
    openApp('/new-order?order=123')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The kitchen printer is out of paper. Check whether ticket 0057 came out in the kitchen. If not, reprint it.',
    )
    await tap('Reprint ticket 0057')
    expect(await screen.findByText('Printed')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(calls).toContain('POST /kots/57/reprint')
  })

  it('cancels an item the kitchen has, with a reason and approval', async () => {
    const { handlers, reply } = orderServer(sentOrder)
    const sent: unknown[] = []
    handlers['POST /orders/123/lines/1/cancel'] = ({ body }) => {
      sent.push(body)
      return (body as { approval?: unknown }).approval
        ? reply({ ...sentOrder, lines: [testLine({ status: 'CANCELLED' })] })
        : problem(403, 'APPROVAL_REQUIRED', 'The kitchen already has this, so an admin must approve cancelling it.')
    }
    openApp('/new-order?order=123')

    await tap('Cancel Chicken Kottu')
    expect(screen.getByText(/stock is not put back/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Keep item' })).toBeInTheDocument()
    await tap('Cancel the item')
    expect(await screen.findByText('Enter the reason.')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Reason'), 'Changed their mind')
    await tap('Cancel the item')
    const approval = within(await screen.findByRole('dialog', { name: 'Admin approval' }))
    await userEvent.type(approval.getByLabelText('Admin username'), 'kamala')
    await userEvent.type(approval.getByLabelText('Admin password'), 'secret')
    await userEvent.click(approval.getByRole('button', { name: 'Approve' }))

    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel Chicken Kottu' })).not.toBeInTheDocument()
    expect(sent.at(-1)).toEqual({
      reason: 'Changed their mind',
      approval: { username: 'kamala', password: 'secret' },
    })
  })

  it('offers open orders on an empty screen, one tap away', async () => {
    const { handlers } = orderServer(testOrder({ tableRef: '5' }))
    let asked: unknown
    handlers['GET /orders'] = ({ params }) => {
      asked = params
      return {
        status: 200,
        data: pageOf([{ ...testOrder({ tableRef: '5' }), customerName: null, overdue: false }]),
      }
    }
    openApp('/new-order')

    const open = within(await screen.findByRole('region', { name: 'Open orders' }))
    expect(asked).toMatchObject({ open: true })
    await userEvent.click(open.getByRole('link', { name: 'Dine-in, table 5 000123 Rs. 1,557.60 Not sent' }))
    expect(await screen.findByRole('heading', { name: 'Order 000123' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Open orders' })).not.toBeInTheDocument()
  })

  it('warns about an item that has run out of ingredients, but lets it be ordered', async () => {
    const { handlers } = orderServer()
    handlers['GET /items'] = () => ({ status: 200, data: pageOf([testItem({ inStock: false }), rice]) })
    openApp('/new-order')

    expect(await screen.findByRole('button', { name: /Seafood/ })).not.toHaveTextContent('Out of stock')
    await tap(/Chicken Kottu.*Out of stock/)
    expect(await screen.findByRole('heading', { name: 'Order 000123' })).toBeInTheDocument()
  })

  it('starts a discount in the box for its value', async () => {
    orderServer(testOrder())
    openApp('/new-order?order=123')

    await tap('Discount')
    expect(screen.getByRole('textbox', { name: 'Discount' })).toHaveFocus()
  })

  it('marks and selects the table box when the order needs a table', async () => {
    const { handlers } = orderServer(testOrder())
    const message = 'Enter the table before sending the order to the kitchen.'
    handlers['POST /orders/123/kots'] = () =>
      problem(400, 'VALIDATION_FAILED', message, { errors: [{ field: 'tableRef', message }] })
    openApp('/new-order?order=123')

    await tap('Send to kitchen')
    expect(await screen.findByText(message)).toBeInTheDocument()
    const table = screen.getByLabelText('Table')
    expect(table).toHaveFocus()
    expect(table).toHaveAttribute('aria-invalid', 'true')
    expect(table).toHaveAccessibleDescription(message)
  })
})
