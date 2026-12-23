import { TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useLowStock } from '@/hooks/useReports'

/** How many ingredients are low (REP-03). Hidden when none are, or when it is not known: taking orders comes first. */
export function LowStockLink() {
  const count = useLowStock().data?.length ?? 0
  if (count === 0) {
    return null
  }
  return (
    <Button asChild variant="outline" className="bg-warning text-warning-foreground hover:bg-warning/70">
      <Link to="/reports?view=low-stock">
        <TriangleAlert aria-hidden="true" />
        {count === 1 ? '1 ingredient is low' : `${count} ingredients are low`}
      </Link>
    </Button>
  )
}
