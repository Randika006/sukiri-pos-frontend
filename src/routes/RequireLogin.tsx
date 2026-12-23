import { Navigate, Outlet, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { CenteredCard } from '@/components/layout/CenteredCard'
import { useAuth } from '@/context/auth-context'
import { ChangePasswordForm } from '@/pages/change-password/ChangePasswordForm'

/** Shows the pages inside it only to a logged-in user. The server enforces access; this is for convenience. */
export function RequireLogin() {
  const { state, retry } = useAuth()
  const location = useLocation()

  switch (state.status) {
    case 'loading':
      return (
        <p role="status" className="p-6 text-muted-foreground">
          Loading…
        </p>
      )
    case 'unavailable':
      return (
        <CenteredCard title="Cannot connect">
          <p>{state.error.message}</p>
          <Button onClick={retry}>Try again</Button>
        </CenteredCard>
      )
    case 'loggedOut':
      // After a login that ended by itself, the same person goes on where they were.
      return (
        <Navigate to="/login" replace state={state.left ? null : { from: location.pathname + location.search }} />
      )
    case 'loggedIn':
      return state.user.mustChangePassword ? (
        <CenteredCard title="Choose a new password">
          <p>Your password is temporary. Choose one that only you know.</p>
          <ChangePasswordForm />
        </CenteredCard>
      ) : (
        <Outlet />
      )
  }
}
