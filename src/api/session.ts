import axios from 'axios'
import type { Session, User } from '@/types/auth'
import { ApiError, toApiError } from './errors'

/** Separate from apiClient, whose interceptors would try to renew the login again. */
export const authClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15_000,
  withCredentials: true,
})

authClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
)

// Kept in memory only. In localStorage, any injected script could read it.
let accessToken: string | null = null
let current: User | null = null
let renewal: Promise<User> | null = null
let onLoginEnded: () => void = () => {}
let onUserChanged: (user: User) => void = () => {}
let onRoleChanged: (user: User) => void = () => {}

export function getAccessToken() {
  return accessToken
}

export function startSession(session: Session): User {
  accessToken = session.accessToken
  current = session.user
  return session.user
}

export function clearSession() {
  accessToken = null
  current = null
}

/** Sets what happens when the server says that the login has ended. */
export function setLoginEndedHandler(handler: () => void) {
  onLoginEnded = handler
}

/**
 * Sets what happens when the login now belongs to someone else. All tabs share one login cookie, so this follows a login
 * in another tab.
 */
export function setUserChangedHandler(handler: (user: User) => void) {
  onUserChanged = handler
}

/** Sets what happens when an admin gave this user another role. */
export function setRoleChangedHandler(handler: (user: User) => void) {
  onRoleChanged = handler
}

/** After a refusal that an admin should not get. The role may have been taken away. */
export function checkRole() {
  if (current?.role === 'ADMIN') {
    renewSession().catch(() => {})
  }
}

/** Gets a new access token with the login cookie. Calls made at the same time share one request. */
export function renewSession(): Promise<User> {
  renewal ??= authClient
    .post<Session>('/auth/refresh')
    .then((response) => {
      const before = current
      const user = startSession(response.data)
      if (before !== null && before.id !== user.id) {
        onUserChanged(user)
        // What the earlier user asked for must not be done in the name of this one.
        throw new ApiError('USER_CHANGED', `${user.fullName} logged in in another tab. Nothing was changed.`)
      }
      if (before !== null && before.role !== user.role) {
        onRoleChanged(user)
      }
      return user
    })
    .catch((error: unknown) => {
      // A lost connection does not mean that the login has ended.
      if (error instanceof ApiError && error.code === 'NOT_AUTHENTICATED') {
        clearSession()
        onLoginEnded()
      }
      throw error
    })
    .finally(() => {
      renewal = null
    })
  return renewal
}
