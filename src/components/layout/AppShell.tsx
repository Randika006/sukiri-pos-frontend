import { KeyRound, LogOut, Menu as MenuIcon, X } from 'lucide-react'
import { Fragment, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { useCurrentUser } from '@/context/auth-context'
import { useOnline } from '@/hooks/useOnline'
import { cn } from '@/lib/utils'
import { screens, screensFor } from '@/routes/navigation'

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
  const online = useOnline()
  /** On a phone the screens are behind a button. Everywhere else they are always shown. */
  const [menuOpen, setMenuOpen] = useState(false)

  const { pathname } = useLocation()
  const label = screens.find(({ path }) => path === pathname)?.label
  const header = useRef<HTMLElement>(null)

  useEffect(() => {
    document.title = label ? `${label} · Sukiri Hotel POS` : 'Sukiri Hotel POS'
    return () => {
      document.title = 'Sukiri Hotel POS'
    }
  }, [label])

  // On a phone, Escape or a tap beside the open menu closes it.
  useEffect(() => {
    if (!menuOpen) {
      return
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        header.current?.querySelector('button')?.focus()
      }
    }
    const onPress = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
    }
  }, [menuOpen])

  return (
    <div className="flex h-dvh flex-col md:flex-row print:block print:h-auto">
      <a
        href="#main"
        className="sr-only z-10 rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header ref={header} className="flex shrink-0 flex-col border-b bg-sidebar md:w-28 md:border-r md:border-b-0 print:hidden">
        <div className="flex items-center justify-between gap-4 py-1 pr-2 pl-4 md:p-0">
          <p className="text-base leading-tight font-semibold text-primary md:w-full md:px-2 md:py-4 md:text-center">
            Sukiri Hotel
          </p>
          <Button
            variant="ghost"
            className="md:hidden"
            aria-expanded={menuOpen}
            aria-controls="screens"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <MenuIcon aria-hidden="true" />}
            Screens
          </Button>
        </div>
        <div
          id="screens"
          // Choosing any screen closes it, and the keyboard goes on in that screen.
          onClick={() => {
            if (menuOpen) {
              setMenuOpen(false)
              document.getElementById('main')?.focus()
            }
          }}
          className={cn(
            'max-h-[calc(100dvh-4rem)] overflow-auto p-2 md:flex md:max-h-none md:min-h-0 md:flex-1 md:flex-col md:justify-between',
            !menuOpen && 'max-md:hidden',
          )}
        >
          <nav aria-label="Main">
            <ul className="grid grid-cols-3 gap-1 md:flex md:flex-col">
              {screensFor(user.role).map(({ path, label, icon: Icon }) => (
                <li key={path} className="md:shrink-0">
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
            className="mt-2 grid shrink-0 grid-cols-3 items-center gap-1 border-t pt-2 md:flex md:flex-col"
          >
            <p className="px-1 text-center md:max-w-24 text-sm break-words text-muted-foreground">{user.fullName}</p>
            <NavLink to="/change-password" className={navLink}>
              <KeyRound aria-hidden="true" className="size-5" />
              Password
            </NavLink>
            <NavLink to="/logout" className={navLink}>
              <LogOut aria-hidden="true" className="size-5" />
              Log out
            </NavLink>
          </section>
        </div>
      </header>
      {/* The message takes its own room, so that the buttons at the bottom of a page stay in view. */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col print:block">
        {!online && (
          <div className="px-4 pt-4 md:px-6">
            <ErrorMessage>This till has no network. Nothing can be saved, sent or paid until it is back.</ErrorMessage>
          </div>
        )}
        <main id="main" tabIndex={-1} className="relative min-h-0 flex-1 space-y-4 overflow-auto p-4 outline-none md:p-6 print:overflow-visible print:p-0">
          {/* A page never keeps what another user typed or opened. */}
          <Fragment key={`${user.id} ${user.role}`}>
            <Outlet />
          </Fragment>
        </main>
      </div>
      {/* At the top, because the buttons to send and pay are at the bottom */}
      <Toaster position="top-center" mobileOffset={{ top: 64 }} closeButton />
    </div>
  )
}
