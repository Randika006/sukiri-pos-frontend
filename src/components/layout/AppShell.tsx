import { KeyRound, LogOut } from 'lucide-react'
import { Fragment, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { toApiError } from '@/api/errors'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { Toaster } from '@/components/ui/sonner'
import { useAuth, useCurrentUser } from '@/context/auth-context'
import { cn } from '@/lib/utils'
import { screensFor } from '@/routes/navigation'

const navItem =
  'flex min-h-14 w-full min-w-20 flex-col items-center justify-center gap-1 rounded-lg px-2 text-center text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-50'

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    navItem,
    isActive ? 'bg-primary text-primary-foreground' : 'text-sidebar-foreground hover:bg-sidebar-accent',
  )

/** Navigation beside the page on tills and tablets, and above it on narrow screens */
export function AppShell() {
  const user = useCurrentUser()
  const { logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string>()

  async function handleLogout() {
    setLoggingOut(true)
    setLogoutError(undefined)
    try {
      await logout()
    } catch (error) {
      // Still logged in, so the next person at the till could use this login.
      setLogoutError(`You are still logged in. ${toApiError(error).message}`)
      setLoggingOut(false)
    }
  }

  return (
    <div className="flex h-dvh flex-col md:flex-row print:block print:h-auto">
      <a
        href="#main"
        className="sr-only z-10 rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="flex shrink-0 flex-col border-b bg-sidebar md:w-28 md:border-r md:border-b-0 print:hidden">
        <p className="px-4 pt-3 text-base leading-tight font-semibold text-primary md:px-2 md:py-4 md:text-center">
          Sukiri Hotel
        </p>
        <div className="flex overflow-auto p-2 md:min-h-0 md:flex-1 md:flex-col md:justify-between">
          <nav aria-label="Main">
            <ul className="flex gap-1 md:flex-col">
              {screensFor(user.role).map(({ path, label, icon: Icon }) => (
                <li key={path} className="shrink-0">
                  <NavLink to={path} className={navLink}>
                    <Icon aria-hidden="true" className="size-5" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <section
            aria-label="Your account"
            className="ml-2 flex shrink-0 items-center gap-1 border-l pl-2 md:mt-2 md:ml-0 md:flex-col md:border-t md:border-l-0 md:pt-2 md:pl-0"
          >
            <p className="max-w-24 px-1 text-center text-sm break-words text-muted-foreground">{user.fullName}</p>
            <NavLink to="/change-password" className={navLink}>
              <KeyRound aria-hidden="true" className="size-5" />
              Password
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className={cn(navItem, 'text-sidebar-foreground hover:bg-sidebar-accent')}
            >
              <LogOut aria-hidden="true" className="size-5" />
              Log out
            </button>
          </section>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="relative min-h-0 flex-1 space-y-4 overflow-auto p-4 outline-none md:p-6 print:overflow-visible print:p-0">
        <ErrorMessage>{logoutError}</ErrorMessage>
        {/* A page never keeps what another user typed or opened. */}
        <Fragment key={user.id}>
          <Outlet />
        </Fragment>
      </main>
      <Toaster position="bottom-right" closeButton />
    </div>
  )
}
