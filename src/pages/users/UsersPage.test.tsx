import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { openApp } from '@/test/openApp'
import { fakeServer, problem, session, testUser } from '@/test/server'

const admin = testUser()
const nimal = testUser({ id: 2, username: 'nimal', fullName: 'Nimal', role: 'CASHIER', version: 3 })

describe('Users screen', () => {
  it('adds a user and shows errors beside the field', async () => {
    const users = [admin]
    let sent: unknown
    const { handlers } = fakeServer({
      'POST /auth/refresh': () => session(admin),
      'GET /users': () => ({ status: 200, data: [...users] }),
      'POST /users': () =>
        problem(400, 'VALIDATION_FAILED', 'Some details are missing or not valid.', {
          errors: [{ field: 'password', message: 'This password is too long.' }],
        }),
    })
    openApp('/users')
    expect(await screen.findByText('Kamala Admin (you)')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Add user' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Add user' }))
    await userEvent.type(dialog.getByLabelText('Full name'), 'නිමල්')
    await userEvent.type(dialog.getByLabelText('Username'), 'nimal')
    expect(await dialog.findByText(/Use English letters/)).toBeInTheDocument()
    await userEvent.clear(dialog.getByLabelText('Full name'))
    await userEvent.type(dialog.getByLabelText('Full name'), 'Nimal')
    await userEvent.type(dialog.getByLabelText('Temporary password'), 'welcome-1')
    await userEvent.click(dialog.getByRole('button', { name: 'Add user' }))
    expect(await dialog.findByText('This password is too long.')).toBeInTheDocument()

    handlers['POST /users'] = ({ body }) => {
      sent = body
      users.push(nimal)
      return { status: 201, data: nimal }
    }
    await userEvent.click(dialog.getByRole('button', { name: 'Add user' }))

    expect(await screen.findByRole('cell', { name: 'nimal' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(sent).toEqual({ fullName: 'Nimal', username: 'nimal', role: 'CASHIER', password: 'welcome-1' })
  })

  it('deactivates a user after stating the effect', async () => {
    let sent: unknown
    fakeServer({
      'POST /auth/refresh': () => session(admin),
      'GET /users': () => ({ status: 200, data: [admin, nimal] }),
      'PUT /users/2': ({ body }) => {
        sent = body
        return { status: 200, data: { ...nimal, active: false } }
      },
    })
    openApp('/users')

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Nimal' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Can log in' }))
    expect(screen.getByText(/Saving logs Nimal out at once/)).toBeInTheDocument()
    // A tap beside the dialog does not throw the change away.
    fireEvent.pointerDown(document.body)
    fireEvent.click(document.body)
    expect(screen.getByRole('switch', { name: 'Can log in' })).not.toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Nimal was saved.')).toBeInTheDocument()
    expect(sent).toEqual({ fullName: 'Nimal', role: 'CASHIER', active: false, version: 3 })
  })

  it('explains why the last admin cannot be changed', async () => {
    fakeServer({
      'POST /auth/refresh': () => session(admin),
      'GET /users': () => ({ status: 200, data: [admin] }),
      'PUT /users/1': () => problem(409, 'LAST_ADMIN', 'This is the only active admin.'),
    })
    openApp('/users')

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Kamala Admin' }))
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'Cashier')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This is the only active admin.')
    expect(screen.queryByRole('button', { name: /Reset password/ })).not.toBeInTheDocument()
  })

  it('resets a password', async () => {
    let sent: unknown
    fakeServer({
      'POST /auth/refresh': () => session(admin),
      'GET /users': () => ({ status: 200, data: [admin, nimal] }),
      'PUT /users/2/password': ({ body }) => {
        sent = body
        return { status: 200, data: nimal }
      },
    })
    openApp('/users')

    await userEvent.click(await screen.findByRole('button', { name: 'Reset password of Nimal' }))
    await userEvent.type(screen.getByLabelText('Temporary password'), 'temporary-1')
    await userEvent.click(screen.getByRole('button', { name: 'Reset password' }))

    await waitFor(() => expect(screen.getByText(/The password of Nimal was reset/)).toBeInTheDocument())
    expect(sent).toEqual({ password: 'temporary-1' })
  })
})
