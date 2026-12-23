import { Form, Formik } from 'formik'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { FormField } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useResetPassword } from '@/hooks/useUsers'
import { showFormError } from '@/lib/form-errors'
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
    <Formik
      initialValues={{ password: '' }}
      validationSchema={resetPasswordSchema}
      onSubmit={async (values, helpers) => {
        helpers.setStatus(undefined)
        try {
          await resetPassword.mutateAsync({ id: user.id, password: values.password })
          onSaved(`The password of ${user.fullName} was reset. Give them the temporary password.`)
        } catch (error) {
          showFormError(error, values, helpers)
        }
      }}
    >
      {({ isSubmitting, status }) => (
        <Dialog open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reset password of {user.fullName}</DialogTitle>
              <DialogDescription>
                This logs them out at once. They choose their own password at the next login.
              </DialogDescription>
            </DialogHeader>
            <Form noValidate className="space-y-4">
              <FormField
                name="password"
                label="Temporary password"
                autoComplete="off"
                hint="At least 8 characters. You can see it, so that you can pass it on."
              />
              <ErrorMessage>{status}</ErrorMessage>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Resetting…' : 'Reset password'}
                </Button>
              </div>
            </Form>
          </DialogContent>
        </Dialog>
      )}
    </Formik>
  )
}
