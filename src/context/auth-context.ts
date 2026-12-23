import { createContext, use } from 'react'
import type { ApiError } from '@/api/errors'
import type { User } from '@/types/auth'

export type AuthState =
  | { status: 'loading' }
  /** The server could not be reached, so it is not known whether someone is logged in. */
  | { status: 'unavailable'; error: ApiError }
  /** `left` is true after pressing Log out. The next user is then probably someone else. */
  | { status: 'loggedOut'; left?: boolean }
  | { status: 'loggedIn'; user: User }

export type Auth = {
  state: AuthState
  retry: () => void
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const auth = use(AuthContext)
  if (!auth) {
    throw new Error('useAuth needs an AuthProvider')
  }
  return auth
}

/** For screens behind the login, where there is always a user */
export function useCurrentUser(): User {
  const { state } = useAuth()
  if (state.status !== 'loggedIn') {
    throw new Error('No user is logged in')
  }
  return state.user
}
