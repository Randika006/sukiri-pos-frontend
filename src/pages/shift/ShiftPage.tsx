import { Banknote } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { EmptyState, ListLoading, LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/context/auth-context'
import { useCurrentShift } from '@/hooks/useShifts'
import { formatDateTime } from '@/lib/date'
import type { CashMovementType, Shift } from '@/types/shift'
import { AllShifts } from './AllShifts'
import { CashMovementDialog } from './CashMovementDialog'
import { CashMovements } from './CashMovements'
import { OpenShiftDialog } from './OpenShiftDialog'
import { ShiftDialog } from './ShiftDialog'

export function ShiftPage() {
  const isAdmin = useCurrentUser().role === 'ADMIN'
  const current = useCurrentShift()
  const [opening, setOpening] = useState(false)
  // Kept here because a shift that was just closed is no longer the current one.
  const [closingId, setClosingId] = useState<number>()

  return (
    <section className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-semibold">Shift</h1>
      {current.isLoadingError ? (
        <LoadError error={current.error} onRetry={() => current.refetch()} />
      ) : current.isPending ? (
        <ListLoading label="Loading your shift…" rows={3} />
      ) : current.data ? (
        <OpenShift shift={current.data} onClose={() => setClosingId(current.data?.id)} />
      ) : (
        <EmptyState
          icon={Banknote}
          title="You have no open shift"
          action={<Button onClick={() => setOpening(true)}>Open a shift</Button>}
        >
          Open one before you take payments. It keeps track of the cash in your drawer.
        </EmptyState>
      )}
      {isAdmin && <AllShifts onChoose={setClosingId} />}

      {opening && (
        <OpenShiftDialog
          onClose={() => setOpening(false)}
          onOpened={() => {
            toast.success('Your shift is open.')
            setOpening(false)
          }}
        />
      )}
      {closingId !== undefined && <ShiftDialog shiftId={closingId} onClose={() => setClosingId(undefined)} />}
    </section>
  )
}

function OpenShift({ shift, onClose }: { shift: Shift; onClose: () => void }) {
  const [moving, setMoving] = useState<CashMovementType>()
  const counted = shift.status === 'COUNTED'

  return (
    <section aria-label="Your shift" className="space-y-4 rounded-xl border bg-card p-4 md:p-6">
      {shift.overdue && (
        <ErrorMessage>This shift is from an earlier day. Close it before you take another payment.</ErrorMessage>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          <div>
            <dt className="text-sm text-muted-foreground">Open since</dt>
            <dd className="font-medium">{formatDateTime(shift.openedAt)}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Opening float</dt>
            <dd className="font-medium">
              <Money amount={shift.openingFloat} />
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2">
          {!counted && (
            <>
              <Button variant="outline" onClick={() => setMoving('IN')}>
                Cash in
              </Button>
              <Button variant="outline" onClick={() => setMoving('OUT')}>
                Cash out
              </Button>
            </>
          )}
          <Button onClick={onClose}>{counted ? 'Finish closing' : 'Count and close'}</Button>
        </div>
      </div>
      {counted && <p>The drawer was counted. Give a reason for the difference to close the shift.</p>}
      <CashMovements movements={shift.movements} />
      {moving && <CashMovementDialog shiftId={shift.id} type={moving} onClose={() => setMoving(undefined)} />}
    </section>
  )
}
