import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { openApp } from '@/test/openApp'
import { fakeServer, problem, session, testLine, testOrder, testSettings, testUser } from '@/test/server'
import type { Order } from '@/types/order'
import type { TaxInvoice } from '@/types/taxInvoice'

const paid = testOrder({ status: 'PAID', lines: [testLine({ status: 'SENT' })] })

const invoice: TaxInvoice = {
  number: '26DEC_SH01_1',
  invoiceDate: '2026-12-23',
  supplyDate: '2026-12-23',
  buyerTin: '987654321',
  buyerName: 'Lanka Traders',
  buyerAddress: 'Colombo 03',
  valueOfSupply: '1320.00',
  vat: '237.60',
  total: '1557.60',
  issuedBy: 'Nimal',
  cancelledAt: null,
  lastPrint: { id: 1, status: 'PRINTED', heading: null, error: null, content: 'TAX INVOICE\n' },
}

function invoiceServer(order: Order = paid, first: TaxInvoice | null = null, vatRegistered = true) {
  let current = first
  const sent: unknown[] = []
  const server = fakeServer({
    'POST /auth/refresh': () => session(testUser({ role: 'CASHIER' })),
    'GET /settings': () => ({ status: 200, data: testSettings({ vatRegistered }) }),
    'GET /orders/123': () => ({ status: 200, data: order }),
    'GET /orders/123/bill': () => ({ status: 204, data: '' }),
    'GET /orders/123/tax-invoice': () => (current ? { status: 200, data: current } : { status: 204, data: '' }),
    'POST /orders/123/tax-invoice': ({ body }) => {
      sent.push(body)
      current = invoice
      return { status: 200, data: invoice }
    },
  })
  return { ...server, sent }
}

const tap = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))

describe('Tax invoice', () => {
  it('checks the buyer’s details, then issues and prints it', async () => {
    const { sent } = invoiceServer()
    openApp('/new-order?order=123')

    await tap('Issue tax invoice')
    expect(screen.getByText(/cannot be changed/)).toBeInTheDocument()
    await tap('Issue and print')
    expect(await screen.findByText('Enter the buyer’s TIN.')).toBeInTheDocument()
    expect(screen.getByText('Enter the buyer’s name.')).toBeInTheDocument()
    expect(screen.getByText('Enter the buyer’s address.')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Buyer’s TIN'), '987654321')
    await userEvent.type(screen.getByLabelText('Buyer’s name'), 'Lanka Traders')
    await userEvent.type(screen.getByLabelText('Buyer’s address'), 'Colombo 03')
    await tap('Issue and print')

    expect(await screen.findByText('Tax invoice 26DEC_SH01_1 was issued.')).toBeInTheDocument()
    expect(screen.getByText('For Lanka Traders, TIN 987654321')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Issue tax invoice' })).not.toBeInTheDocument()
    expect(sent).toEqual([
      { governmentBody: false, buyerTin: '987654321', buyerName: 'Lanka Traders', buyerAddress: 'Colombo 03' },
    ])
  })

  it('starts from the customer, and lets a government body have no TIN', async () => {
    const customer = { id: 7, name: 'Kandy Council', phone: '+94812345678' }
    const { handlers, sent } = invoiceServer({ ...paid, customer })
    handlers['GET /customers/7'] = () => ({
      status: 200,
      data: { ...customer, email: null, address: 'Kandy', tin: null, notes: null, active: true, version: 0 },
    })
    openApp('/new-order?order=123')

    await tap('Issue tax invoice')
    expect(await screen.findByLabelText('Buyer’s name')).toHaveValue('Kandy Council')
    expect(screen.getByLabelText('Buyer’s address')).toHaveValue('Kandy')
    await userEvent.click(screen.getByRole('switch', { name: 'The buyer is a government body' }))
    await tap('Issue and print')
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({ governmentBody: true, buyerTin: '' })
  })

  it('shows why it is refused', async () => {
    const { handlers } = invoiceServer()
    const message = 'An admin must first enter the TIN and address of the business in Settings.'
    handlers['POST /orders/123/tax-invoice'] = () => problem(409, 'TAX_INVOICE_NOT_ALLOWED', message)
    openApp('/new-order?order=123')

    await tap('Issue tax invoice')
    await userEvent.type(screen.getByLabelText('Buyer’s TIN'), '987654321')
    await userEvent.type(screen.getByLabelText('Buyer’s name'), 'Lanka Traders')
    await userEvent.type(screen.getByLabelText('Buyer’s address'), 'Colombo 03')
    await tap('Issue and print')
    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(message)
  })

  it('asks for the original back after a void', async () => {
    invoiceServer({ ...paid, status: 'VOIDED' }, { ...invoice, cancelledAt: '2026-12-23T15:00:00Z' })
    openApp('/new-order?order=123')
    expect(await screen.findByText(/Take the original back/)).toBeInTheDocument()
  })

  it.each([
    ['no VAT was charged', { ...paid, vatRate: '0.00' }, true],
    ['the business is not VAT-registered', paid, false],
    ['the order was voided', { ...paid, status: 'VOIDED' as const }, true],
  ])('is not offered when %s', async (_, order, vatRegistered) => {
    const { calls } = invoiceServer(order, null, vatRegistered)
    openApp('/new-order?order=123')

    await waitFor(() => expect(calls).toEqual(expect.arrayContaining(['GET /orders/123/tax-invoice', 'GET /settings'])))
    expect(await screen.findByRole('heading', { name: /Order 000123/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Issue tax invoice' })).not.toBeInTheDocument()
  })
})
