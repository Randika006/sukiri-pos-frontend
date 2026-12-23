import type { ReactNode } from 'react'
import { Money } from '@/components/common/Money'
import { cn } from '@/lib/utils'

type FiguresProps = { title: string; note?: string; children: ReactNode }

/** A titled group of figures, one on each line */
export function Figures({ title, note, children }: FiguresProps) {
  return (
    <section aria-label={title} className="break-inside-avoid space-y-2 rounded-xl border bg-card p-4">
      <h3 className="font-semibold">{title}</h3>
      <dl className="space-y-1.5 text-sm">{children}</dl>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
    </section>
  )
}

type FigureProps = {
  label: string
  strong?: boolean
} & ({ amount: string } | { children: ReactNode })

export function Figure({ label, strong, ...value }: FigureProps) {
  return (
    <div className={cn('flex justify-between gap-4', strong && 'border-t pt-1.5 font-semibold')}>
      <dt>{label}</dt>
      <dd className="text-right tabular-nums">{'amount' in value ? <Money amount={value.amount} /> : value.children}</dd>
    </div>
  )
}
