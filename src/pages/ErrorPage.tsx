import { Button } from '@/components/ui/button'

/** Shown when a page crashes, in place of a blank screen */
export function ErrorPage() {
  return (
    <main className="mx-auto max-w-prose space-y-4 p-6">
      <h1 className="text-2xl font-semibold">This page stopped working</h1>
      <p>Reload the page. If you were working on an order, open it again and check it before continuing.</p>
      <Button onClick={() => window.location.reload()}>Reload the page</Button>
    </main>
  )
}
