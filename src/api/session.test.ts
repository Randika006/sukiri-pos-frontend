import { AxiosError } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeServer, notLoggedIn, session, testUser } from '@/test/server'
import { apiClient } from './client'
import { clearSession, setLoginEndedHandler, startSession } from './session'

const loginEnded = vi.fn()

beforeEach(() => {
  clearSession()
  loginEnded.mockReset()
  setLoginEndedHandler(loginEnded)
})

describe('renewing the login', () => {
  it('renews once for requests that fail together, then repeats them', async () => {
    startSession({ accessToken: 'old', user: testUser() })
    const { calls } = fakeServer({
      'POST /auth/refresh': () => session(testUser(), 'new'),
      'GET /items': ({ token }) => (token === 'new' ? { status: 200, data: 'items' } : notLoggedIn),
      'POST /orders': ({ token, body }) => (token === 'new' ? { status: 201, data: body } : notLoggedIn),
    })

    const [items, order] = await Promise.all([apiClient.get('/items'), apiClient.post('/orders', { table: '5' })])

    expect(items.data).toBe('items')
    expect(order.data).toEqual({ table: '5' })
    expect(calls.filter((call) => call === 'POST /auth/refresh')).toHaveLength(1)
    expect(loginEnded).not.toHaveBeenCalled()
  })

  it('ends the login when the server refuses to renew it', async () => {
    fakeServer({ 'POST /auth/refresh': () => notLoggedIn, 'GET /items': () => notLoggedIn })

    await expect(apiClient.get('/items')).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' })
    expect(loginEnded).toHaveBeenCalledOnce()
  })

  it('keeps the login when only the connection is lost', async () => {
    fakeServer({
      'POST /auth/refresh': () => {
        throw new AxiosError('Network Error', 'ERR_NETWORK')
      },
      'GET /items': () => notLoggedIn,
    })

    await expect(apiClient.get('/items')).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
    expect(loginEnded).not.toHaveBeenCalled()
  })

  it('repeats a request only once', async () => {
    const { calls } = fakeServer({
      'POST /auth/refresh': () => session(testUser()),
      'GET /items': () => notLoggedIn,
    })

    await expect(apiClient.get('/items')).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' })
    expect(calls).toEqual(['GET /items', 'POST /auth/refresh', 'GET /items'])
  })
})
