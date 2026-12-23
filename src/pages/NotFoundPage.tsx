import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <section className="max-w-prose space-y-4">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p>There is no page at this address. It may have been typed wrongly.</p>
      <Button asChild>
        <Link to="/new-order">Go to New order</Link>
      </Button>
    </section>
  )
}
