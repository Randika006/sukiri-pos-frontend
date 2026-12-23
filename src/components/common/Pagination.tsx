import { Button } from '@/components/ui/button'
import type { PageOf } from '@/types/api'

type PaginationProps = {
  page: PageOf<unknown>
  /** What is listed, such as "items" */
  noun: string
  onChange: (page: number) => void
}

export function Pagination({ page: { page, size, totalElements, totalPages }, noun, onChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }
  const first = page * size + 1
  const last = Math.min(first + size - 1, totalElements)
  return (
    <nav aria-label={`Pages of ${noun}`} className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm text-muted-foreground tabular-nums">
        {first}–{last} of {totalElements} {noun}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" disabled={page === 0} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button variant="outline" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  )
}
