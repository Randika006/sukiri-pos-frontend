import { NavLink, Outlet } from 'react-router'
import { cn } from '@/lib/utils'
import { screens } from '@/routes/navigation'

/** Navigation beside the page on tills and tablets, and above it on narrow screens */
export function AppShell() {
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <a
        href="#main"
        className="sr-only z-10 rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="flex shrink-0 flex-col border-b bg-sidebar md:w-28 md:border-r md:border-b-0">
        <p className="px-4 pt-3 text-base leading-tight font-semibold text-primary md:px-2 md:py-4 md:text-center">
          Sukiri Hotel
        </p>
        <nav aria-label="Main" className="overflow-auto p-2">
          <ul className="flex gap-1 md:flex-col">
            {screens.map(({ path, label, icon: Icon }) => (
              <li key={path} className="shrink-0">
                <NavLink
                  to={path}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-14 min-w-20 flex-col items-center justify-center gap-1 rounded-lg px-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'text-sidebar-foreground hover:bg-sidebar-accent',
                    )
                  }
                >
                  <Icon aria-hidden="true" className="size-5" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="min-h-0 flex-1 overflow-auto p-4 outline-none md:p-6">
        <Outlet />
      </main>
    </div>
  )
}
