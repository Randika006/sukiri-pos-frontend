import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from './routes'

function open(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

describe('app shell', () => {
  it('starts on the New order screen', async () => {
    open('/')

    expect(await screen.findByRole('heading', { name: 'New order' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'New order' })).toHaveAttribute('aria-current', 'page')
  })

  it('moves between screens and marks the current one', async () => {
    open('/new-order')

    await userEvent.click(screen.getByRole('link', { name: 'Stock' }))

    expect(await screen.findByRole('heading', { name: 'Stock' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Stock' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'New order' })).not.toHaveAttribute('aria-current')
  })

  it('offers a way back from an unknown address', async () => {
    open('/nowhere')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to New order' })).toHaveAttribute('href', '/new-order')
  })
})
