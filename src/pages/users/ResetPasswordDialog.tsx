import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField } from '@/components/common/FormField'
import { useResetPassword } from '@/hooks/useUsers'
import type { User } from '@/types/auth'
import { resetPasswordSchema } from '@/validation/user'

type ResetPasswordDialogProps = {
  user: User
  onClose: () => void
  onSaved: (message: string) => void
}

export function ResetPasswordDialog({ user, onClose, onSaved }: ResetPasswordDialogProps) {
  const resetPassword = useResetPassword()

  return (
    <AppDialog
      title={`Reset password of ${user.fullName}`}
      description="This logs them out at once. They choose their own password at the next login."
      onClose={onClose}
    >
      <DialogForm
        initialValues={{ password: '' }}
        validationSchema={resetPasswordSchema}
        submitLabel="Reset password"
        pendingLabel="Resetting…"
        onCancel={onClose}
        onSubmit={async ({ password }) => {
          await resetPassword.mutateAsync({ id: user.id, password })
          onSaved(`The password of ${user.fullName} was reset. Give them the temporary password.`)
        }}
      >
        <FormField
          name="password"
          label="Temporary password"
          autoComplete="off"
          hint="At least 8 characters. You can see it, so that you can pass it on."
        />
      </DialogForm>
    </AppDialog>
  )
}
