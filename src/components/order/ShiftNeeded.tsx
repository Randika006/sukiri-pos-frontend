import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import type { Shift } from '@/types/shift'

type ShiftNeededProps = { shift: Shift | null; purpose: string; onClose: () => void }

/** Shown instead of a form that could not work without an open shift */
export function ShiftNeeded({ shift, purpose, onClose }: ShiftNeededProps) {
  return (
    <div className="space-y-4">
      <p>
        {shift
          ? `Your shift must be closed first. Then open a new one to ${purpose}.`
          : `Open a shift before you ${purpose}, so that the cash in your drawer is counted.`}
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button asChild>
          <Link to="/shift">Go to Shift</Link>
        </Button>
      </div>
    </div>
  )
}
