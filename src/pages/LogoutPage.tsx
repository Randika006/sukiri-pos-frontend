import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { toApiError } from '@/api/errors'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { CenteredCard } from '@/components/layout/CenteredCard'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth-context'

/** Logging out is a page of its own, so that a page with unsaved changes can ask first. */
export function LogoutPage() {
  const { state, logout } = useAuth()
  const { key } = useLocation()
  const [error, setError] = useState<string>()
  const started = useRef<string>(undefined)

  async function leave() {
    setError(undefined)
    try {
      await logout()
    } catch (failure) {
      // Still logged in, so the next person at the till could use this login.
      setError(`You are still logged in. ${toApiError(failure).message}`)
    }
  }

  useEffect(() => {
    if (state.status === 'loggedIn' && started.current !== key) {
      started.current = key
      void leave()
    }
  })

  return (
    <CenteredCard title="Log out">
      {error ? (
        <>
          <ErrorMessage>{error}</ErrorMessage>
          <div className="flex gap-2">
            <Button onClick={leave}>Try again</Button>
            <Button asChild variant="outline">
              <Link to="/">Go back</Link>
            </Button>
          </div>
        </>
      ) : (
        <p role="status">Logging out…</p>
      )}
    </CenteredCard>
  )
}
