import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as api from '@/api/auth'
import { toApiError } from '@/api/errors'
import { renewSession, setLoginEndedHandler } from '@/api/session'
import { AuthContext, type Auth, type AuthState } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  // The cookie may still hold a login from before the page was loaded.
  const restore = useCallback(() => {
    renewSession().then(
      (user) => setState({ status: 'loggedIn', user }),
      (error: unknown) => {
        const failure = toApiError(error)
        setState(
          failure.code === 'NOT_AUTHENTICATED'
            ? { status: 'loggedOut' }
            : { status: 'unavailable', error: failure },
        )
      },
    )
  }, [])

  useEffect(() => {
    setLoginEndedHandler(() => {
      // The next user must not see data loaded for this one.
      queryClient.clear()
      setState({ status: 'loggedOut' })
    })
    restore()
    return () => setLoginEndedHandler(() => {})
  }, [queryClient, restore])

  const auth = useMemo<Auth>(
    () => ({
      state,
      retry: () => {
        setState({ status: 'loading' })
        restore()
      },
      login: async (username, password) => {
        const user = await api.login(username, password)
        queryClient.clear()
        setState({ status: 'loggedIn', user })
      },
      logout: async () => {
        await api.logout()
        queryClient.clear()
        setState({ status: 'loggedOut' })
      },
      changePassword: async (currentPassword, newPassword) => {
        const user = await api.changePassword(currentPassword, newPassword)
        setState({ status: 'loggedIn', user })
      },
    }),
    [state, restore, queryClient],
  )

  return <AuthContext value={auth}>{children}</AuthContext>
}
