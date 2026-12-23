import type { ReactNode } from 'react'

/** Page layout for screens shown before the user can use the app */
export function CenteredCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-sidebar p-4">
      <div className="w-full max-w-sm space-y-6 rounded-xl border bg-card p-6">
        <div className="space-y-1">
          <p className="font-semibold text-primary">Sukiri Hotel</p>
          <h1 className="text-2xl font-semibold">{title}</h1>
        </div>
        {children}
      </div>
    </main>
  )
}
