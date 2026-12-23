import type { Screen } from '@/routes/navigation'

/** Stands in for a screen until its feature is built */
export function ComingSoonPage({ screen }: { screen: Screen }) {
  return (
    <section className="max-w-prose space-y-2">
      <h1 className="text-2xl font-semibold">{screen.label}</h1>
      <p>{screen.purpose}</p>
      <p className="text-muted-foreground">This screen has not been built yet.</p>
    </section>
  )
}
