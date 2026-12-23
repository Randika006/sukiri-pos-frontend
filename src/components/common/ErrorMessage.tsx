import { CircleAlert } from 'lucide-react'

/** Announced by screen readers as soon as it appears */
export function ErrorMessage({ children }: { children?: string }) {
  if (!children) {
    return null
  }
  return (
    <p role="alert" className="flex gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
      <CircleAlert aria-hidden="true" className="size-5 shrink-0" />
      {children}
    </p>
  )
}
