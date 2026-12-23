import { useFormikContext } from 'formik'
import { useId, useState } from 'react'
import { AppDialog } from '@/components/common/AppDialog'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { PrintRow } from '@/components/common/PrintRow'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCloseShift, useReprintShiftReport, useShift } from '@/hooks/useShifts'
import { denominations, describeDifference, totalOf } from '@/lib/cash'
import { formatDateTime } from '@/lib/date'
import { formatMoney } from '@/lib/money'
import type { Shift, ShiftResult } from '@/types/shift'
import { countSchema, differenceSchema } from '@/validation/shift'
import { CashMovements } from './CashMovements'

/** Counts and closes a shift, step by step, and shows the result. It stays one dialog, so the focus never jumps away. */
export function ShiftDialog({ shiftId, onClose }: { shiftId: number; onClose: () => void }) {
  const { data: shift, isError, error, refetch } = useShift(shiftId)

  return (
    <AppDialog {...headingOf(shift)} onClose={onClose} className="sm:max-w-lg">
      {shift ? (
        <Step shift={shift} onClose={onClose} />
      ) : isError ? (
        <LoadError error={error} onRetry={() => refetch()} />
      ) : (
        <ListLoading label="Loading the shift…" rows={3} />
      )}
    </AppDialog>
  )
}

function headingOf(shift: Shift | undefined): { title: string; description: string } {
  switch (shift?.status) {
    case undefined:
      return { title: 'Shift', description: 'Loading its details.' }
    case 'OPEN':
      return {
        title: `Count the drawer of ${shift.userName}`,
        description:
          'Count all the cash, including the opening float. Once saved, the count cannot change. The expected amount is shown after that.',
      }
    case 'COUNTED':
      return {
        title: 'The count does not match',
        description:
          'Give a reason to close the shift. It is printed on the report and does not change revenue or profit.',
      }
    case 'CLOSED':
      return {
        title: `Shift of ${shift.userName}`,
        description: `${formatDateTime(shift.openedAt)} to ${formatDateTime(shift.closedAt!)}. Closed by ${shift.closedBy}.`,
      }
  }
}

type StepProps = { shift: Shift; onClose: () => void }

function Step(props: StepProps) {
  switch (props.shift.status) {
    case 'OPEN':
      return <CountStep {...props} />
    case 'COUNTED':
      return <DifferenceStep {...props} />
    case 'CLOSED':
      return <ClosedStep {...props} />
  }
}

function CountStep({ shift, onClose }: StepProps) {
  const closeShift = useCloseShift(shift.id)
  /** The count to confirm, because it cannot change once it is saved */
  const [counted, setCounted] = useState<string>()
  return (
    <>
      <DialogForm
        initialValues={{ countedCash: '' }}
        validationSchema={countSchema}
        submitLabel="Save count"
        enterMovesOn
        onCancel={onClose}
        onSubmit={async ({ countedCash }) => setCounted(countedCash.trim())}
      >
        <DrawerCounter />
        <FormField name="countedCash" label="Counted cash" prefix="Rs." inputMode="decimal" autoComplete="off" />
      </DialogForm>
      {counted !== undefined && (
        <ConfirmDialog
          title={`Save a count of ${formatMoney(counted)}?`}
          description="It cannot be changed after this. The expected cash is shown next."
          confirmLabel="Save count"
          cancelLabel="Count again"
          pendingLabel="Saving…"
          onConfirm={async () => {
            await closeShift.mutateAsync({ countedCash: counted })
            setCounted(undefined)
          }}
          onClose={() => setCounted(undefined)}
        />
      )}
    </>
  )
}

const isWhole = (count = '') => /^\d*$/.test(count)

/** Adds up notes and coins into the total. The total can also be typed directly. */
function DrawerCounter() {
  const id = useId()
  const { values, setFieldValue } = useFormikContext<{ countedCash: string }>()
  const [counts, setCounts] = useState<Partial<Record<number, string>>>({})
  const wrong = Object.values(counts).some((count) => !isWhole(count))
  const total = wrong ? '' : totalOf(counts)

  function change(value: number, typed: string) {
    const next = { ...counts, [value]: typed.trim().slice(0, 5) }
    setCounts(next)
    void setFieldValue('countedCash', Object.values(next).every(isWhole) ? totalOf(next) : '')
  }

  // A total typed by hand replaces the notes, which would no longer agree with it.
  if (Object.keys(counts).length > 0 && values.countedCash !== total) {
    setCounts({})
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">How many of each note and coin? (optional)</legend>
      <div className="grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-4">
        {denominations.map((value) => (
          <div key={value} className="space-y-1">
            <Label htmlFor={`${id}-${value}`} className="text-muted-foreground">
              Rs. {value.toLocaleString('en')}
            </Label>
            <Input
              id={`${id}-${value}`}
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={counts[value] ?? ''}
              aria-invalid={!isWhole(counts[value])}
              aria-describedby={isWhole(counts[value]) ? undefined : `${id}-error`}
              onChange={(event) => change(value, event.target.value)}
            />
          </div>
        ))}
      </div>
      {wrong && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          Enter how many notes or coins there are, as a whole number such as 25.
        </p>
      )}
    </fieldset>
  )
}

function DifferenceStep({ shift, onClose }: StepProps) {
  const closeShift = useCloseShift(shift.id)
  return (
    <div className="min-w-0 space-y-4">
      {shift.result && <Figures shift={shift} result={shift.result} />}
      <DialogForm
        initialValues={{ reason: '' }}
        validationSchema={differenceSchema}
        submitLabel="Close shift"
        pendingLabel="Closing…"
        onCancel={onClose}
        onSubmit={async ({ reason }) => {
          await closeShift.mutateAsync({ reason: reason.trim() })
        }}
      >
        <FormField
          name="reason"
          label="Reason for the difference"
          placeholder="Such as: wrong change given, or not known"
          autoComplete="off"
        />
      </DialogForm>
    </div>
  )
}

function ClosedStep({ shift, onClose }: StepProps) {
  const reprint = useReprintShiftReport()
  return (
    <div className="min-w-0 space-y-4">
      {shift.result && <Figures shift={shift} result={shift.result} />}
      {shift.movements.length > 0 && <CashMovements movements={shift.movements} />}
      {shift.lastPrint && (
        <PrintRow
          title="Shift report"
          name="shift report"
          place="at the bill printer"
          job={shift.lastPrint}
          onReprint={() => reprint.mutateAsync(shift.id)}
        />
      )}
      <div className="flex justify-end">
        <Button onClick={onClose}>Done</Button>
      </div>
    </div>
  )
}

function Figures({ shift, result }: { shift: Shift; result: ShiftResult }) {
  const rows = [
    ['Opening float', shift.openingFloat],
    ['Cash sales', result.cashSales],
    ['Cash in', result.cashIn],
    ['Cash out', `-${result.cashOut}`],
    ['Cash refunds', `-${result.cashRefunds}`],
  ]
  return (
    <section aria-label="Shift figures" className="space-y-2 rounded-lg bg-muted p-4 text-sm">
      <dl className="space-y-1">
        {rows.map(([label, amount]) => (
          <Row key={label} label={label} amount={amount} />
        ))}
      </dl>
      <dl className="space-y-1 border-t pt-2">
        <Row label="Expected cash" amount={result.expectedCash} />
        <Row label="Counted cash" amount={result.countedCash} />
        <div className="flex justify-between gap-4 text-base font-semibold">
          <dt>Difference</dt>
          <dd className="tabular-nums">{describeDifference(result.difference)}</dd>
        </div>
      </dl>
      {result.differenceReason && <p className="wrap-anywhere">Reason: {result.differenceReason}</p>}
      <dl className="space-y-1 border-t pt-2">
        <Row label="Card sales (not in the drawer)" amount={result.cardSales} />
        <Row label="Card refunds (not in the drawer)" amount={`-${result.cardRefunds}`} />
      </dl>
    </section>
  )
}

function Row({ label, amount }: { label: string; amount: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>
        <Money amount={amount.replace(/^-(0\.00)$/, '$1')} />
      </dd>
    </div>
  )
}
