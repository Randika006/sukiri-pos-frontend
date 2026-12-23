import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { AxiosError } from 'axios'
import { openApp } from '@/test/openApp'
import { fakeServer, notLoggedIn, pageOf, problem, session, testUser } from '@/test/server'

const cashier = testUser({ id: 2, username: 'nimal', fullName: 'Nimal', role: 'CASHIER' })

describe('app shell', () => {
  it('starts on the New order screen', async () => {
    fakeServer({ 'POST /auth/refresh': () => session(testUser()) })
    openApp('/')

    expect(await screen.findByRole('heading', { name: 'New order' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New order' })).toHaveAttribute('aria-current', 'page')
  })

  it('moves between screens and marks the current one', async () => {
    fakeServer({ 'POST /auth/refresh': () => session(testUser()) })
    openApp('/new-order')

    await userEvent.click(await screen.findByRole('link', { name: 'Stock' }))

    expect(await screen.findByRole('heading', { name: 'Stock' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Stock' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'New order' })).not.toHaveAttribute('aria-current')
  })

  it('opens the screens behind a button on a phone, until one is chosen', async () => {
    fakeServer({ 'POST /auth/refresh': () => session(testUser()) })
    openApp('/new-order')

    const button = await screen.findByRole('button', { name: 'Screens' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
    await userEvent.click(button)
    await userEvent.click(screen.getByRole('link', { name: 'Stock' }))
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(document.title).toBe('Stock · Sukiri Hotel POS')
  })

  it('offers a way back from an unknown address', async () => {
    fakeServer({ 'POST /auth/refresh': () => session(testUser()) })
    openApp('/nowhere')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to New order' })).toHaveAttribute('href', '/new-order')
  })

  it('shows cashiers only the screens they can use', async () => {
    fakeServer({ 'POST /auth/refresh': () => session(cashier) })
    openApp('/users')

    expect(await screen.findByRole('heading', { name: 'Admins only' })).toBeInTheDocument()
    const links = screen.getAllByRole('link').map((link) => link.textContent)
    expect(links).toEqual(['Skip to content', 'New order', 'Shift', 'Orders', 'Customers', 'Reports', 'Password', 'Log out'])
  })
})

describe('login', () => {
  it('asks for a login, then opens the page that was wanted', async () => {
    const { handlers } = fakeServer({
      'POST /auth/refresh': () => notLoggedIn,
      'POST /auth/login': () => problem(401, 'BAD_CREDENTIALS', 'The username or password is wrong.'),
    })
    openApp('/orders')

    const button = await screen.findByRole('button', { name: 'Log in' })
    await userEvent.click(button)
    expect(await screen.findByText('Enter your username.')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Username'), ' nimal ')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(button)
    expect(await screen.findByRole('alert')).toHaveTextContent('The username or password is wrong.')
    expect(screen.getByLabelText('Password')).toHaveValue('')

    let sent: unknown
    handlers['POST /auth/login'] = ({ body }) => {
      sent = body
      return session(cashier)
    }
    await userEvent.type(screen.getByLabelText('Password'), 'right-one')
    await userEvent.click(button)
    expect(await screen.findByRole('heading', { name: 'Orders' })).toBeInTheDocument()
    expect(sent).toEqual({ username: 'nimal', password: 'right-one' })
  })

  it('opens the same order again after a login', async () => {
    fakeServer({
      'POST /auth/refresh': () => notLoggedIn,
      'POST /auth/login': () => session(cashier),
      'GET /orders/123': () => problem(404, 'NOT_FOUND', 'Order was not found.'),
    })
    openApp('/new-order?order=123')

    await userEvent.type(await screen.findByLabelText('Username'), 'nimal')
    await userEvent.type(screen.getByLabelText('Password'), 'right-one')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('heading', { name: 'Order 000123' })).toBeInTheDocument()
  })

  it('does not ask for a login when the server cannot be reached', async () => {
    const { handlers } = fakeServer({
      'POST /auth/refresh': () => {
        throw new AxiosError('Network Error', 'ERR_NETWORK')
      },
    })
    openApp('/orders')
    expect(await screen.findByRole('heading', { name: 'Cannot connect' })).toBeInTheDocument()

    handlers['POST /auth/refresh'] = () => session(cashier)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Orders' })).toBeInTheDocument()
  })

  it('makes a user replace a temporary password first', async () => {
    fakeServer({
      'POST /auth/refresh': () => session({ ...cashier, mustChangePassword: true }),
      'POST /auth/change-password': () => session(cashier, 'token-2'),
    })
    openApp('/orders')

    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Log out Nimal' })).toHaveAttribute('href', '/logout')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Current password'), 'temporary')
    await userEvent.type(screen.getByLabelText('New password'), 'my-own-password')
    await userEvent.type(screen.getByLabelText('New password again'), 'different')
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText('The two passwords are different.')).toBeInTheDocument()

    await userEvent.clear(screen.getByLabelText('New password again'))
    await userEvent.type(screen.getByLabelText('New password again'), 'my-own-password')
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByRole('heading', { name: 'Orders' })).toBeInTheDocument()
  })

  it('logs out, and says so when that fails', async () => {
    const { handlers } = fakeServer({
      'GET /orders': () => ({ status: 200, data: pageOf([]) }),
      'POST /auth/refresh': () => session(cashier),
      'POST /auth/logout': () => problem(500, 'INTERNAL_ERROR', 'Something went wrong.'),
    })
    openApp('/orders')

    await userEvent.click(await screen.findByRole('link', { name: 'Log out' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('You are still logged in.')

    handlers['POST /auth/logout'] = () => ({ status: 204 })
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument())

    // The next user does not land on the page of this one.
    handlers['POST /auth/login'] = () => session(testUser())
    await userEvent.type(screen.getByLabelText('Username'), 'admin')
    await userEvent.type(screen.getByLabelText('Password'), 'right-one')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('heading', { name: 'New order' })).toBeInTheDocument()
  })

  it('starts again as the user who logged in in another tab', async () => {
    let current = testUser({ fullName: 'Kamala' })
    let ended = false
    const customers = () =>
      ended ? notLoggedIn : { status: 200, data: pageOf([{ id: 7, name: `Seen by ${current.fullName}`, phone: '+94771234567', email: null, address: null, tin: null, notes: null, active: true, version: 0 }]) }
    fakeServer({
      'POST /auth/refresh': () => {
        ended = false
        return session(current, `token of ${current.fullName}`)
      },
      'GET /customers': customers,
    })
    openApp('/customers')
    expect(await screen.findByText('Seen by Kamala')).toBeInTheDocument()
    await userEvent.type(screen.getByRole('searchbox'), 'x')

    current = cashier
    ended = true
    await userEvent.type(screen.getByRole('searchbox'), 'y')

    expect(await screen.findByText('Seen by Nimal')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Your account' })).toHaveTextContent('Nimal')
    expect(screen.getByRole('searchbox')).toHaveValue('')
    expect(screen.queryByText('Seen by Kamala')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument()
    expect(await screen.findByText(/Nimal logged in in another tab/)).toBeInTheDocument()
  })

  it('shows the right screens as soon as the role was changed', async () => {
    let current = testUser({ fullName: 'Kamala' })
    fakeServer({
      'POST /auth/refresh': () => session(current),
      'GET /users': () =>
        current.role === 'ADMIN'
          ? { status: 200, data: [current] }
          : problem(403, 'FORBIDDEN', 'Only an admin can do this.'),
    })
    openApp('/users')
    expect(await screen.findByText('Kamala (you)')).toBeInTheDocument()

    current = { ...current, role: 'CASHIER' }
    fireEvent(window, new Event('visibilitychange'))
    expect(await screen.findByRole('heading', { name: 'Admins only' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument()
    expect(await screen.findByText(/Your role was changed/)).toBeInTheDocument()
  })
})
