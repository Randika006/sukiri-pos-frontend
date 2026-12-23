import { toast } from 'sonner'
import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import { useSafeRepeat } from '@/hooks/useSafeRepeat'
import { useAddCashMovement } from '@/hooks/useShifts'
import { formatMoney } from '@/lib/money'
import type { CashMovementType } from '@/types/shift'
import { cashMovementSchema } from '@/validation/shift'

type CashMovementDialogProps = { shiftId: number; type: CashMovementType; onClose: () => void }

export function CashMovementDialog({ shiftId, type, onClose }: CashMovementDialogProps) {
  const addMovement = useAddCashMovement(shiftId)
  const { once, unsure } = useSafeRepeat()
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
          await once((requestKey) =>
            addMovement.mutateAsync({ requestKey, type, amount: amount.trim(), reason: reason.trim() }),
          )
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
