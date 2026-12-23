import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import { cancelSchema } from '@/validation/order'

type CancelDialogProps = {
  title: string
  submitLabel: string
  keepLabel: string
  onCancelled: (reason: string) => Promise<unknown>
  onClose: () => void
}

/** For something the kitchen already has. The admin's approval is asked for after this. */
export function CancelDialog({ title, submitLabel, keepLabel, onCancelled, onClose }: CancelDialogProps) {
  return (
    <AppDialog
      title={title}
      description="A ticket tells the kitchen to stop. The stock is not put back, because the food has normally been prepared."
      onClose={onClose}
    >
      <DialogForm
        initialValues={{ reason: '' }}
        validationSchema={cancelSchema}
        submitLabel={submitLabel}
        cancelLabel={keepLabel}
        destructive
        pendingLabel="Cancelling…"
        onCancel={onClose}
        onSubmit={async ({ reason }) => {
          await onCancelled(reason.trim())
          onClose()
        }}
      >
        <FormField name="reason" label="Reason" placeholder="Such as: the customer changed their mind" autoComplete="off" />
      </DialogForm>
    </AppDialog>
  )
}
