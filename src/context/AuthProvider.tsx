import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import * as api from '@/api/auth'
import { toApiError } from '@/api/errors'
import { clearSession, renewSession, setLoginEndedHandler, setRoleChangedHandler, setUserChangedHandler } from '@/api/session'
import { AuthContext, type Auth, type AuthState } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  // The cookie may still hold a login from before the page was loaded.
  const restore = useCallback(() => {
    // Whoever it belongs to is the user. Nobody was here before.
    clearSession()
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
    setUserChangedHandler((user) => {
      queryClient.clear()
      setState({ status: 'loggedIn', user })
      toast.info(`${user.fullName} logged in in another tab, so this tab now works for them too. Anything unfinished here was not saved.`, {
        id: 'user-changed',
        duration: 15_000,
      })
    })
    setRoleChangedHandler((user) => {
      queryClient.clear()
      setState({ status: 'loggedIn', user })
      toast.info('Your role was changed, so you see different screens now.', { duration: 15_000 })
    })
    restore()
    return () => {
      setRoleChangedHandler(() => {})
      setLoginEndedHandler(() => {})
      setUserChangedHandler(() => {})
    }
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
        setState({ status: 'loggedOut', left: true })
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
