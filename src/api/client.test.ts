import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { apiClient } from './client'

function failWith(status: number, data: unknown) {
  return (config: InternalAxiosRequestConfig) => {
    const response = { status, data, config, headers: {}, statusText: '' } as AxiosResponse
    return Promise.reject(new AxiosError('failed', undefined, config, null, response))
  }
}

describe('apiClient', () => {
  it('passes on the code, message and extra fields of a problem response', async () => {
    const adapter = failWith(409, {
      status: 409,
      code: 'INSUFFICIENT_STOCK',
      detail: 'Not enough stock to send this order.',
      shortages: [{ ingredient: 'Chicken' }],
    })

    await expect(apiClient.get('/orders', { adapter })).rejects.toMatchObject({
      name: 'ApiError',
      code: 'INSUFFICIENT_STOCK',
      status: 409,
      message: 'Not enough stock to send this order.',
      problem: { shortages: [{ ingredient: 'Chicken' }] },
    })
  })

  it('explains that the server cannot be reached', async () => {
    const adapter = (config: InternalAxiosRequestConfig) =>
      Promise.reject(new AxiosError('Network Error', 'ERR_NETWORK', config))

    await expect(apiClient.get('/orders', { adapter })).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: expect.stringContaining('Cannot reach the server'),
    })
  })

  it('copes with an answer that did not come from the API', async () => {
    const adapter = failWith(502, '<html>Bad gateway</html>')

    await expect(apiClient.get('/orders', { adapter })).rejects.toMatchObject({
      code: 'UNKNOWN_ERROR',
      status: 502,
    })
  })
})
