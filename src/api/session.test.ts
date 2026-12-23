import { AxiosError } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeServer, notLoggedIn, session, testUser } from '@/test/server'
import { apiClient } from './client'
import { clearSession, setLoginEndedHandler, setUserChangedHandler, startSession } from './session'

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

  it('does not repeat a request as someone else who logged in in another tab', async () => {
    const userChanged = vi.fn()
    setUserChangedHandler(userChanged)
    startSession({ accessToken: 'old', user: testUser({ id: 1 }) })
    const other = testUser({ id: 2, fullName: 'Nimal' })
    const { calls } = fakeServer({
      'POST /auth/refresh': () => session(other, 'new'),
      'POST /orders': ({ token }) => (token === 'new' ? { status: 201 } : notLoggedIn),
      'GET /items': ({ token }) => (token === 'new' ? { status: 200, data: 'items' } : notLoggedIn),
    })

    await expect(apiClient.post('/orders', {})).rejects.toMatchObject({ code: 'USER_CHANGED' })
    expect(calls).toEqual(['POST /orders', 'POST /auth/refresh'])
    expect(userChanged).toHaveBeenCalledExactlyOnceWith(other)
    // From here on the tab belongs to the new user.
    expect((await apiClient.get('/items')).data).toBe('items')
  })
})
