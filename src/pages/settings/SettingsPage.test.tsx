import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'
import { openApp } from '@/test/openApp'
import { fakeServer, problem, session, testSettings, testUser } from '@/test/server'

function settingsServer(settings = testSettings()) {
  return fakeServer({
    'POST /auth/refresh': () => session(testUser()),
    'GET /settings': () => ({ status: 200, data: settings }),
  })
}

async function retype(label: string, text: string) {
  const box = await screen.findByLabelText(label)
  await userEvent.clear(box)
  await userEvent.type(box, text)
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save settings' }))

describe('Settings screen', () => {
  it('shows that it is loading, then the current settings', async () => {
    const { handlers } = settingsServer()
    // Made before the request, so that it can be answered at any moment
    let answer = () => {}
    const answered = new Promise<{ status: number; data: unknown }>((resolve) => {
      answer = () => resolve({ status: 200, data: testSettings() })
    })
    handlers['GET /settings'] = () => answered
    openApp('/settings')

    expect(await screen.findByText('Loading settings…')).toBeInTheDocument()
    answer()
    expect(await screen.findByLabelText('Business name')).toHaveValue('Sukiri Hotel')
    expect(screen.getByLabelText('VAT rate')).toHaveValue('18')
    expect(screen.getByRole('switch', { name: 'Charge it on dine-in orders' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Charge it on takeaway orders' })).not.toBeChecked()
  })

  it('can try again after loading fails', async () => {
    const { handlers } = settingsServer()
    const working = handlers['GET /settings']
    handlers['GET /settings'] = () => {
      throw new AxiosError('Network Error', 'ERR_NETWORK')
    }
    openApp('/settings')

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')
    handlers['GET /settings'] = working
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByLabelText('Business name')).toBeInTheDocument()
  })

  it('saves changes and confirms with a message', async () => {
    const { handlers } = settingsServer()
    let sent: unknown
    handlers['PUT /settings'] = ({ body }) => {
      sent = body
      return { status: 200, data: testSettings({ vatRate: '15.50', phone: '011 234 5678', version: 4 }) }
    }
    openApp('/settings')

    await retype('VAT rate', '15.5')
    await retype('Phone (optional)', ' 011 234 5678 ')
    expect(screen.getByText('You have unsaved changes.')).toBeInTheDocument()
    await save()

    expect(await screen.findByText('Settings were saved.')).toBeInTheDocument()
    expect(sent).toMatchObject({ vatRate: '15.5', phone: '011 234 5678', serviceChargeRate: '10', version: 3 })
    expect(screen.queryByText('You have unsaved changes.')).not.toBeInTheDocument()

    // The next save starts from the new version.
    await retype('VAT rate', '18')
    await save()
    await waitFor(() => expect(sent).toMatchObject({ vatRate: '18', version: 4 }))
  })

  it('checks the details before sending them', async () => {
    const { calls } = settingsServer()
    openApp('/settings')

    await retype('Business name', ' ')
    await retype('Phone (optional)', '12345')
    await retype('TIN (optional)', '123')
    await retype('Service charge rate', '10.555')
    await retype('VAT rate', '100.01')
    await retype('Receipt footer (optional)', 'ස්තුතියි')
    await save()

    expect(await screen.findByText('Enter the business name.')).toBeInTheDocument()
    expect(screen.getByText(/Enter a Sri Lankan number/)).toBeInTheDocument()
    expect(screen.getByText('A TIN has exactly 9 digits.')).toBeInTheDocument()
    expect(screen.getAllByText(/Enter a percentage from 0 to 100/)).toHaveLength(2)
    expect(screen.getByText(/Use English letters/)).toBeInTheDocument()
    expect(calls).not.toContain('PUT /settings')
  })

  it('shows the discount limit in rupees', async () => {
    settingsServer()
    openApp('/settings')

    expect(
      await screen.findByText('On a Rs. 5,000.00 order, a cashier can give up to Rs. 500.00.'),
    ).toBeInTheDocument()
    await retype('Cashier discount limit', '12.5')
    expect(screen.getByText(/up to Rs. 625.00/)).toBeInTheDocument()
    await retype('Cashier discount limit', '500')
    expect(screen.queryByText(/On a Rs. 5,000.00 order/)).not.toBeInTheDocument()
  })

  it('shows what the server refuses, and keeps what was typed', async () => {
    const { handlers } = settingsServer()
    handlers['PUT /settings'] = () =>
      problem(400, 'VALIDATION_FAILED', 'Some details are missing or not valid.', {
        errors: [{ field: 'tin', message: 'This TIN is not accepted.' }],
      })
    openApp('/settings')

    await retype('TIN (optional)', '123456789')
    await save()
    expect(await screen.findByText('This TIN is not accepted.')).toBeInTheDocument()

    handlers['PUT /settings'] = () => problem(500, 'INTERNAL_ERROR', 'Something went wrong.')
    await save()
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    expect(screen.getByLabelText('TIN (optional)')).toHaveValue('123456789')
  })

  it('asks before changing what menu prices include', async () => {
    const { calls, handlers } = settingsServer()
    handlers['PUT /settings'] = ({ body }) => ({ status: 200, data: { ...(body as object), version: 4 } })
    openApp('/settings')

    await userEvent.click(await screen.findByRole('switch', { name: 'Menu prices include VAT' }))
    await save()
    let dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.getByText(/changes what customers pay/)).toBeInTheDocument()
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
    expect(calls).not.toContain('PUT /settings')

    await save()
    dialog = within(await screen.findByRole('alertdialog'))
    await userEvent.click(dialog.getByRole('button', { name: 'Change and save' }))
    expect(await screen.findByText('Settings were saved.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save settings' })).toBeEnabled()
  })

  it('loads the latest settings when someone else changed them', async () => {
    const { handlers } = settingsServer()
    openApp('/settings')
    await retype('VAT rate', '15')

    handlers['GET /settings'] = () => ({ status: 200, data: testSettings({ vatRate: '20.00', version: 4 }) })
    handlers['PUT /settings'] = () => problem(409, 'STALE_DATA', 'Someone else changed this record.')
    await save()

    expect(await screen.findByText(/Someone else changed the settings/)).toBeInTheDocument()
    expect(screen.getByLabelText('VAT rate')).toHaveValue('20')
  })

  it('warns before unsaved changes are lost', async () => {
    settingsServer()
    openApp('/settings')
    await retype('VAT rate', '15')

    await userEvent.click(screen.getByRole('link', { name: 'Orders' }))
    await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))
    expect(screen.getByLabelText('VAT rate')).toHaveValue('15')

    await userEvent.click(screen.getByRole('link', { name: 'Orders' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Leave' }))
    expect(await screen.findByRole('heading', { name: 'Orders' })).toBeInTheDocument()
  })

  it('is closed to cashiers', async () => {
    const { calls, handlers } = settingsServer()
    handlers['POST /auth/refresh'] = () => session(testUser({ role: 'CASHIER' }))
    openApp('/settings')

    expect(await screen.findByRole('heading', { name: 'Admins only' })).toBeInTheDocument()
    expect(calls).not.toContain('GET /settings')
  })

  it('goes to the first wrong detail, and asks before logging out loses changes', async () => {
    fakeServer({
      'POST /auth/refresh': () => session(testUser()),
      'GET /settings': () => ({ status: 200, data: testSettings() }),
    })
    openApp('/settings')

    await userEvent.clear(await screen.findByLabelText('Business name'))
    await userEvent.click(screen.getByRole('button', { name: 'Save settings' }))
    expect(await screen.findByText('Not saved. Correct the marked details first.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Business name')).toHaveFocus())

    await userEvent.click(screen.getByRole('link', { name: 'Log out' }))
    expect(await screen.findByRole('alertdialog', { name: 'Leave without saving?' })).toBeInTheDocument()
  })
})
