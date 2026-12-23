import { useState } from 'react'
import { toast } from 'sonner'
import { ApiError, isAnswerLost, toApiError } from '@/api/errors'
import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import { useAddCashMovement } from '@/hooks/useShifts'
import { formatMoney } from '@/lib/money'
import type { CashMovementType } from '@/types/shift'
import { cashMovementSchema } from '@/validation/shift'

type CashMovementDialogProps = { shiftId: number; type: CashMovementType; onClose: () => void }

export function CashMovementDialog({ shiftId, type, onClose }: CashMovementDialogProps) {
  const addMovement = useAddCashMovement(shiftId)
  // One key for as long as the dialog is open, so that a repeat after a lost connection is counted once.
  const [requestKey] = useState(() => crypto.randomUUID())
  const [unsure, setUnsure] = useState(false)
  const isIn = type === 'IN'

  return (
    <AppDialog
      title={isIn ? 'Put cash in' : 'Take cash out'}
      description="For anything that is not a sale. It is shown on the shift report."
      onClose={onClose}
    >
      <DialogForm
        initialValues={{ amount: '', reason: '' }}
        validationSchema={cashMovementSchema}
        submitLabel={unsure ? 'Try again' : isIn ? 'Record cash in' : 'Record cash out'}
        locked={unsure}
        onCancel={onClose}
        onSubmit={async ({ amount, reason }) => {
          try {
            await addMovement.mutateAsync({ requestKey, type, amount: amount.trim(), reason: reason.trim() })
          } catch (error) {
            const answerLost = isAnswerLost(error)
            setUnsure(answerLost)
            throw answerLost
              ? new ApiError(
                  toApiError(error).code,
                  'The connection was lost, so this may or may not have been saved. Try again: it will be counted only once.',
                )
              : error
          }
          toast.success(`${formatMoney(amount.trim())} ${isIn ? 'put in' : 'taken out'}.`)
          onClose()
        }}
      >
        <FormField name="amount" label="Amount" prefix="Rs." inputMode="decimal" autoComplete="off" />
        <FormField
          name="reason"
          label="Reason"
          placeholder={isIn ? 'Such as: change from the bank' : 'Such as: bought gas'}
          autoComplete="off"
        />
      </DialogForm>
    </AppDialog>
  )
}
