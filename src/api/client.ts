import axios, { isAxiosError, type InternalAxiosRequestConfig } from 'axios'
import { toApiError } from './errors'
import { checkRole, getAccessToken, renewSession } from './session'

type RetriableConfig = InternalAxiosRequestConfig & { retried?: boolean }

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15_000,
})

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const failure = toApiError(error)
    const config = isAxiosError(error) ? (error.config as RetriableConfig | undefined) : undefined
    if (failure.code === 'FORBIDDEN') {
      checkRole()
    }
    if (failure.code !== 'NOT_AUTHENTICATED' || !config || config.retried) {
      throw failure
    }
    // The access token lasts 15 minutes. Renew it once, then repeat the request.
    await renewSession()
    config.retried = true
    return apiClient.request(config)
  },
)
