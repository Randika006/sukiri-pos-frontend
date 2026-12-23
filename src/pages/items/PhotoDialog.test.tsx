import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { shrinkPhoto } from '@/lib/photo'
import { openApp } from '@/test/openApp'
import { fakeServer, pageOf, problem, session, testItem, testUser } from '@/test/server'
import type { Item } from '@/types/menu'

// jsdom cannot open pictures.
vi.mock('@/lib/photo', async (original) => ({ ...(await original<object>()), shrinkPhoto: vi.fn() }))

const small = new Blob(['small'], { type: 'image/jpeg' })
const file = new File(['large'], 'kottu.jpg', { type: 'image/jpeg' })

function itemServer(first: Item = testItem()) {
  let item = first
  const sent: unknown[] = []
  const server = fakeServer({
    'POST /auth/refresh': () => session(testUser()),
    'GET /categories': () => ({ status: 200, data: [{ id: 1, name: 'Kottu', sortOrder: 0, active: true, version: 0 }] }),
    'GET /items': () => ({ status: 200, data: pageOf([item]) }),
    'GET /reports/low-stock': () => ({ status: 200, data: [] }),
    'PUT /items/1/image': ({ body }) => {
      sent.push((body as FormData).get('image'))
      item = { ...item, imageId: 'new-photo' }
      return { status: 200, data: item }
    },
    'DELETE /items/1/image': () => {
      item = { ...item, imageId: null }
      return { status: 200, data: item }
    },
  })
  return { ...server, sent }
}

const tap = async (name: string | RegExp) => userEvent.click(await screen.findByRole('button', { name }))
const photos = () => [...document.querySelectorAll('img')].map((image) => image.getAttribute('src'))

beforeEach(() => {
  vi.mocked(shrinkPhoto).mockResolvedValue(small)
  URL.createObjectURL = () => 'blob:preview'
  URL.revokeObjectURL = () => {}
})

describe('Item photo', () => {
  it('shows the chosen photo, then saves it', async () => {
    const { sent } = itemServer()
    openApp('/items')

    await tap('Photo of Chicken Kottu')
    expect(screen.getByText('No photo yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save photo' })).toBeDisabled()
    await userEvent.upload(screen.getByLabelText('Photo file'), file)
    expect(await screen.findByRole('img', { name: 'The photo you chose' })).toHaveAttribute('src', 'blob:preview')
    await tap('Save photo')

    expect(await screen.findByText('The photo of Chicken Kottu was saved.')).toBeInTheDocument()
    expect(sent).toHaveLength(1)
    expect((sent[0] as File).size).toBe(small.size)
    await waitFor(() => expect(photos()).toEqual([expect.stringMatching(/\/item-images\/new-photo$/)]))
  })

  it('says why a file cannot be used', async () => {
    const { handlers } = itemServer()
    vi.mocked(shrinkPhoto).mockRejectedValueOnce(new Error('not a picture'))
    openApp('/items')

    await tap('Photo of Chicken Kottu')
    await userEvent.upload(screen.getByLabelText('Photo file'), file)
    expect(await screen.findByRole('alert')).toHaveTextContent('cannot be opened as a picture')

    const message = 'This file is too large. Use one of up to 2 MB.'
    handlers['PUT /items/1/image'] = () =>
      problem(400, 'VALIDATION_FAILED', 'Some details are not valid.', { errors: [{ field: 'image', message }] })
    await userEvent.upload(screen.getByLabelText('Photo file'), file)
    await screen.findByRole('img', { name: 'The photo you chose' })
    await tap('Save photo')
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })

  it('removes a photo', async () => {
    itemServer(testItem({ imageId: 'old-photo' }))
    openApp('/items')

    await tap('Photo of Chicken Kottu')
    await tap('Remove photo')
    expect(await screen.findByText('The photo of Chicken Kottu was removed.')).toBeInTheDocument()
    await waitFor(() => expect(photos()).toEqual([]))
  })

  it('appears on the order screen, without changing the name of the button', async () => {
    const { handlers } = itemServer(testItem({ imageId: 'old-photo' }))
    handlers['GET /settings'] = () => ({ status: 200, data: {} })
    openApp('/new-order')

    const button = await screen.findByRole('button', { name: 'Chicken Kottu Rs. 1,200.00' })
    expect(button.querySelector('img')).toHaveAttribute('src', expect.stringMatching(/\/item-images\/old-photo$/))
  })
})
