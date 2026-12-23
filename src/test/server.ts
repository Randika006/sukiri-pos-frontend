import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { apiClient } from '@/api/client'
import { authClient } from '@/api/session'
import type { User } from '@/types/auth'

export type FakeRequest = { body: unknown; token?: string }
type Reply = { status: number; data?: unknown }
type Handler = (request: FakeRequest) => Reply | Promise<Reply>

/** Answers API requests in tests. Keys look like "GET /users". */
export function fakeServer(handlers: Record<string, Handler>) {
  const calls: string[] = []
  const adapter = async (config: InternalAxiosRequestConfig) => {
    const key = `${config.method?.toUpperCase()} ${config.url}`
    calls.push(key)
    const handler = handlers[key]
    if (!handler) {
      throw new Error(`No fake answer for ${key}`)
    }
    const { status, data } = await handler({
      body: config.data ? JSON.parse(config.data) : undefined,
      token: config.headers.get('Authorization')?.toString().replace('Bearer ', ''),
    })
    const response = { status, data, config, headers: {}, statusText: '' } as AxiosResponse
    if (status >= 400) {
      throw new AxiosError('failed', undefined, config, null, response)
    }
    return response
  }
  apiClient.defaults.adapter = adapter
  authClient.defaults.adapter = adapter
  return { calls, handlers }
}

export function problem(status: number, code: string, detail: string, extra: object = {}): Reply {
  return { status, data: { status, code, detail, ...extra } }
}

export const notLoggedIn = problem(401, 'NOT_AUTHENTICATED', 'Log in to continue.')

export function testUser(changes: Partial<User> = {}): User {
  return {
    id: 1,
    username: 'admin',
    fullName: 'Kamala Admin',
    role: 'ADMIN',
    active: true,
    mustChangePassword: false,
    version: 0,
    ...changes,
  }
}

export function session(user: User, accessToken = 'token-1'): Reply {
  return { status: 200, data: { accessToken, user } }
}
