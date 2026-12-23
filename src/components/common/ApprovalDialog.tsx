import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import type { Approval } from '@/types/order'
import { approvalSchema } from '@/validation/order'

type ApprovalDialogProps = {
  /** Why approval is needed */
  message: string
  onApprove: (approval: Approval) => Promise<void>
  onClose: () => void
}

/** An admin enters their own login on this screen. It approves one action and does not log the cashier out. */
export function ApprovalDialog({ message, onApprove, onClose }: ApprovalDialogProps) {
  return (
    <AppDialog title="Admin approval" description={message} onClose={onClose}>
      <DialogForm
        initialValues={{ username: '', password: '' }}
        validationSchema={approvalSchema}
        submitLabel="Approve"
        pendingLabel="Checking…"
        retype="password"
        onCancel={onClose}
        onSubmit={({ username, password }) => onApprove({ username: username.trim(), password })}
      >
        <FormField name="username" label="Admin username" autoComplete="off" autoCapitalize="none" />
        <FormField name="password" label="Admin password" type="password" autoComplete="off" />
      </DialogForm>
    </AppDialog>
  )
}
