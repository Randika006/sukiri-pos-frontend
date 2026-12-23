import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import { openApp } from '@/test/openApp'
import { fakeServer, pageOf, problem, session, testOrder, testUser } from '@/test/server'
import type { Customer } from '@/types/customer'

const nimal: Customer = {
  id: 1,
  name: 'Nimal Perera',
  phone: '+94771234567',
  email: null,
  address: 'Kandy',
  tin: '123456789',
  notes: 'Likes it spicy',
  active: true,
  version: 2,
}

function customerServer(customers: Customer[] = [nimal]) {
  return fakeServer({
    'POST /auth/refresh': () => session(testUser({ role: 'CASHIER' })),
    'GET /customers': ({ params }) => ({
      status: 200,
      data: pageOf(
        customers.filter(
          ({ name, active }) => name.includes(String(params.search)) && (active || params.includeInactive === true),
        ),
      ),
    }),
  })
}

describe('Customers screen', () => {
  it('lists customers with the phone number as people write it', async () => {
    customerServer()
    openApp('/customers')

    const row = await screen.findByRole('row', { name: /Nimal Perera/ })
    expect(row).toHaveTextContent('077 123 4567')
    expect(row).toHaveTextContent('TIN 123456789')
    expect(row).toHaveTextContent('Likes it spicy')
  })

  it('can try again after loading fails', async () => {
    const { handlers } = customerServer()
    const working = handlers['GET /customers']
    handlers['GET /customers'] = () => {
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }
    openApp('/customers')

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')
    handlers['GET /customers'] = working
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Nimal Perera')).toBeInTheDocument()
  })

  it('checks the details, then adds the customer', async () => {
    const customers: Customer[] = []
    const { calls, handlers } = customerServer(customers)
    let sent: unknown
    handlers['POST /customers'] = ({ body }) => {
      sent = body
      customers.push(nimal)
      return { status: 201, data: nimal }
    }
    openApp('/customers')

    expect(await screen.findByText('No customers yet')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add customer' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Add customer' }))
    await userEvent.type(dialog.getByLabelText('Phone'), '12345')
    await userEvent.type(dialog.getByLabelText('Email (optional)'), 'nimal')
    await userEvent.type(dialog.getByLabelText('TIN (optional)'), '123')
    await userEvent.click(dialog.getByRole('button', { name: 'Add customer' }))
    expect(await dialog.findByText('Enter a name.')).toBeInTheDocument()
    expect(dialog.getByText(/Enter a phone number such as/)).toBeInTheDocument()
    expect(dialog.getByText(/Enter an email address/)).toBeInTheDocument()
    expect(dialog.getByText('A TIN has exactly 9 digits.')).toBeInTheDocument()
    expect(calls).not.toContain('POST /customers')

    await userEvent.type(dialog.getByLabelText('Name'), ' Nimal Perera ')
    await userEvent.clear(dialog.getByLabelText('Phone'))
    await userEvent.type(dialog.getByLabelText('Phone'), '077-123 4567')
    await userEvent.clear(dialog.getByLabelText('Email (optional)'))
    await userEvent.clear(dialog.getByLabelText('TIN (optional)'))
    await userEvent.click(dialog.getByRole('button', { name: 'Add customer' }))

    expect(await screen.findByText('Nimal Perera was added.')).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Nimal Perera/ })).toBeInTheDocument()
    expect(sent).toEqual({ name: 'Nimal Perera', phone: '077-123 4567', email: '', address: '', tin: '', notes: '' })
  })

  it.each([
    ['Kamal', 'Name'],
    ['0719998888', 'Phone'],
  ])('starts a new customer from the search "%s"', async (searched, label) => {
    customerServer()
    openApp('/customers')

    await userEvent.type(await screen.findByLabelText('Search by name or phone'), searched)
    await userEvent.click(await screen.findByRole('button', { name: `Add “${searched}”` }))
    expect(within(await screen.findByRole('dialog')).getByLabelText(label)).toHaveValue(searched)
  })

  it('edits a customer, and shows whose number it already is', async () => {
    const { handlers } = customerServer()
    const message = 'This number already belongs to Kamal.'
    handlers['PUT /customers/1'] = () =>
      problem(409, 'DUPLICATE_PHONE', message, { errors: [{ field: 'phone', message }] })
    openApp('/customers')

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Nimal Perera' }))
    const phone = screen.getByLabelText('Phone')
    expect(phone).toHaveValue('077 123 4567')
    await userEvent.clear(phone)
    await userEvent.type(phone, '0719998888')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(phone).toHaveAttribute('aria-invalid', 'true')

    let sent: unknown
    handlers['PUT /customers/1'] = ({ body }) => {
      sent = body
      return { status: 200, data: nimal }
    }
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Nimal Perera was saved.')).toBeInTheDocument()
    expect(sent).toMatchObject({ phone: '0719998888', active: true, version: 2 })
  })

  it('shows past orders and the total spent', async () => {
    const { handlers } = customerServer()
    const order = { ...testOrder({ status: 'PAID' }), customerName: nimal.name, overdue: false }
    handlers['GET /customers/1/orders'] = () => ({
      status: 200,
      data: { totalSpent: '1557.60', orders: pageOf([order]) },
    })
    openApp('/customers')

    await userEvent.click(await screen.findByRole('button', { name: 'Orders of Nimal Perera' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Orders of Nimal Perera' }))
    expect(await dialog.findByText('Total spent:')).toHaveTextContent('Rs. 1,557.60')
    expect(dialog.getByRole('row', { name: /000123/ })).toHaveTextContent('Paid')
  })

  it('removes a customer after asking, and can restore them', async () => {
    const customers = [nimal]
    const { handlers } = customerServer(customers)
    handlers['PUT /customers/1'] = ({ body }) => {
      customers[0] = { ...nimal, active: (body as Customer).active }
      return { status: 200, data: customers[0] }
    }
    openApp('/customers')

    await userEvent.click(await screen.findByRole('button', { name: 'Remove Nimal Perera' }))
    expect(screen.getByText(/Past orders keep them/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(await screen.findByText('Nimal Perera was removed.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('row', { name: /Nimal/ })).not.toBeInTheDocument())

    await userEvent.click(screen.getByRole('switch', { name: 'Show removed' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Restore Nimal Perera' }))
    expect(await screen.findByText('Nimal Perera was restored.')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Edit Nimal Perera' })).toBeInTheDocument()
  })
})
