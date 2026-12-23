import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import { openApp } from '@/test/openApp'
import { fakeServer, pageOf, problem, session, testIngredient, testSettings, testUser } from '@/test/server'

const chicken = testIngredient()
const eggs = testIngredient({ id: 2, name: 'Eggs', unit: 'PIECE', quantity: '5.000', lowStockLevel: '10.000', low: true })
const oil = testIngredient({ id: 3, name: 'Oil', unit: 'MILLILITRE', quantity: '0.000', low: true })

function stockServer() {
  return fakeServer({
    'POST /auth/refresh': () => session(testUser()),
    'GET /settings': () => ({ status: 200, data: testSettings() }),
    'GET /ingredients': ({ params }) => ({
      status: 200,
      // Two pages, to check that both are loaded
      data: { ...pageOf(params.page === 0 ? [chicken, eggs] : [oil]), totalPages: 2 },
    }),
  })
}

const saved = (quantityAfter: string) => ({ status: 201, data: { quantityAfter } })

describe('Stock screen', () => {
  it('marks ingredients that are low or have run out, and can show only those', async () => {
    stockServer()
    openApp('/stock')

    expect(within(await screen.findByRole('row', { name: /Eggs/ })).getByText('Low stock')).toBeInTheDocument()
    expect(within(screen.getByRole('row', { name: /Oil/ })).getByText('Out of stock')).toBeInTheDocument()
    const chickenRow = screen.getByRole('row', { name: /Chicken/ })
    expect(chickenRow).toHaveTextContent('1,500 g')
    expect(chickenRow).toHaveTextContent('Rs. 320.00 per kg')
    expect(chickenRow).not.toHaveTextContent('Low stock')

    await userEvent.click(screen.getByRole('button', { name: 'Low stock 2' }))
    expect(screen.queryByRole('row', { name: /Chicken/ })).not.toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Eggs/ })).toBeInTheDocument()
  })

  it('records a delivery with its cost and VAT', async () => {
    const { handlers } = stockServer()
    let sent: unknown
    handlers['POST /ingredients/1/deliveries'] = ({ body }) => {
      sent = body
      return saved('6500.000')
    }
    openApp('/stock')

    await userEvent.click(await screen.findByRole('button', { name: 'Update stock of Chicken' }))
    await userEvent.type(screen.getByLabelText('Quantity received'), '5000')
    expect(screen.getByText('Stock after this: 6,500 g')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Total cost before VAT'), '1800')
    expect(screen.queryByRole('switch', { name: /claim this VAT/ })).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('VAT paid (optional)'), '324.00')
    await userEvent.click(screen.getByRole('switch', { name: /claim this VAT/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Add delivery' }))

    expect(await screen.findByText('Chicken: 6,500 g in stock.')).toBeInTheDocument()
    expect(sent).toEqual({
      requestKey: expect.any(String),
      quantity: '5000',
      costBeforeVat: '1800',
      vatPaid: '324.00',
      vatReclaimable: false,
    })
  })

  it('counts supplier VAT as a cost when the business is not VAT-registered', async () => {
    const { handlers } = stockServer()
    handlers['GET /settings'] = () => ({ status: 200, data: testSettings({ vatRegistered: false }) })
    let sent: unknown
    handlers['POST /ingredients/1/deliveries'] = ({ body }) => {
      sent = body
      return saved('2500.000')
    }
    openApp('/stock')

    await userEvent.click(await screen.findByRole('button', { name: 'Update stock of Chicken' }))
    await userEvent.type(screen.getByLabelText('Quantity received'), '1000')
    await userEvent.type(screen.getByLabelText('Total cost before VAT'), '1000')
    await userEvent.type(screen.getByLabelText('VAT paid (optional)'), '180')
    expect(await screen.findByText(/the business is not VAT-registered/)).toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: /claim this VAT/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add delivery' }))

    await waitFor(() => expect(sent).toMatchObject({ vatPaid: '180', vatReclaimable: false }))
  })

  it('needs a reason for a correction, and shows when stock is too low for it', async () => {
    const { handlers } = stockServer()
    let sent: unknown
    handlers['POST /ingredients/1/adjustments'] = ({ body }) => {
      sent = body
      return (body as { quantityChange: string }).quantityChange === '-2000'
        ? problem(409, 'INSUFFICIENT_STOCK', 'Not enough stock. Chicken: 1500 g left, 2000 g needed.')
        : saved('1450.000')
    }
    openApp('/stock')

    await userEvent.click(await screen.findByRole('button', { name: 'Update stock of Chicken' }))
    await userEvent.click(screen.getByRole('tab', { name: 'Correction' }))
    await userEvent.type(screen.getByLabelText('Quantity to remove'), '2000')
    expect(screen.getByText('Only 1,500 g in stock.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Save correction' }))
    expect(await screen.findByText('Enter the reason.')).toBeInTheDocument()
    expect(sent).toBeUndefined()

    await userEvent.type(screen.getByLabelText('Reason'), 'Weekly count')
    await userEvent.click(screen.getByRole('button', { name: 'Save correction' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('1500 g left, 2000 g needed')

    await userEvent.clear(screen.getByLabelText('Quantity to remove'))
    await userEvent.type(screen.getByLabelText('Quantity to remove'), '50')
    await userEvent.click(screen.getByRole('button', { name: 'Save correction' }))
    expect(await screen.findByText('Chicken: 1,450 g in stock.')).toBeInTheDocument()
    expect(sent).toMatchObject({ quantityChange: '-50', reason: 'Weekly count' })
  })

  it('repeats exactly the same change after a lost connection', async () => {
    const { handlers } = stockServer()
    const sent: unknown[] = []
    handlers['POST /ingredients/1/wastage'] = ({ body }) => {
      sent.push(body)
      if (sent.length === 1) {
        throw new AxiosError('Network Error', 'ERR_NETWORK')
      }
      return saved('1400.000')
    }
    openApp('/stock')

    await userEvent.click(await screen.findByRole('button', { name: 'Update stock of Chicken' }))
    await userEvent.click(screen.getByRole('tab', { name: 'Wastage' }))
    await userEvent.type(screen.getByLabelText('Quantity lost'), '100')
    await userEvent.click(screen.getByRole('button', { name: 'Record wastage' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('it will be counted only once')
    expect(screen.getByLabelText('Quantity lost')).toBeDisabled()
    expect(screen.getByRole('tab', { name: 'Delivery' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent).toHaveLength(2)
    expect(sent[1]).toEqual(sent[0])
  })

  it('explains why an ingredient cannot be removed', async () => {
    const { handlers } = stockServer()
    handlers['PUT /ingredients/1'] = () =>
      problem(409, 'INGREDIENT_IN_USE', 'Active items use this ingredient: Chicken Kottu. Change their recipes first.')
    openApp('/stock')

    await userEvent.click(await screen.findByRole('button', { name: 'Remove Chicken' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Chicken Kottu')

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove Chicken' })).toHaveFocus())
  })
})
