import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { toApiError } from '@/api/errors'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

export function ListLoading({ label, rows = 6 }: { label: string; rows?: number }) {
  return (
    <div role="status" className="space-y-2">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, row) => (
        <Skeleton key={row} className="h-14 w-full" />
      ))}
    </div>
  )
}

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="space-y-4">
      <ErrorMessage>{toApiError(error).message}</ErrorMessage>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  children: string
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, children, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-14 text-center">
      <Icon aria-hidden="true" className="size-8 text-muted-foreground" />
      <div className="space-y-1">
        <h2 className="font-semibold">{title}</h2>
        <p className="max-w-prose text-sm text-muted-foreground">{children}</p>
      </div>
      {action}
    </div>
  )
}
