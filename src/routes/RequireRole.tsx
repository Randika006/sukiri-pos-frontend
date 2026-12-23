import type { ReactNode } from 'react'
import { useCurrentUser } from '@/context/auth-context'
import type { Role } from '@/types/auth'

export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  if (roles.includes(useCurrentUser().role)) {
    return children
  }
  return (
    <section className="max-w-prose space-y-2">
      <h1 className="text-2xl font-semibold">Admins only</h1>
      <p>Your login cannot open this screen. Ask an admin if you need it.</p>
    </section>
  )
}
