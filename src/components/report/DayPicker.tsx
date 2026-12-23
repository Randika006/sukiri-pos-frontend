import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '@/components/common/IconButton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { today } from '@/lib/date'

type DayPickerProps = {
  date: string
  onChange: (date: string) => void
  /** What the arrows move by, such as "week" */
  step: string
  /** Undefined when there is nowhere to go, or not known yet */
  previous?: string
  next?: string
}

export function DayPicker({ date, onChange, step, previous, next }: DayPickerProps) {
  return (
    <div className="flex items-center gap-1">
      <IconButton
        icon={ChevronLeft}
        label={`Previous ${step}`}
        disabled={!previous}
        onClick={() => previous && onChange(previous)}
      />
      <Input
        type="date"
        aria-label="Date"
        className="w-auto"
        value={date}
        max={today()}
        onChange={(event) => event.target.value && onChange(event.target.value)}
      />
      <IconButton icon={ChevronRight} label={`Next ${step}`} disabled={!next} onClick={() => next && onChange(next)} />
      <Button variant="outline" disabled={date === today()} onClick={() => onChange(today())}>
        Today
      </Button>
    </div>
  )
}
