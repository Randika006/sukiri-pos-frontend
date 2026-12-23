import { Form, Formik } from 'formik'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { FormField } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth-context'
import { showFormError } from '@/lib/form-errors'
import { changePasswordSchema } from '@/validation/user'

export function ChangePasswordForm({ onChanged }: { onChanged?: () => void }) {
  const { changePassword } = useAuth()

  return (
    <Formik
      initialValues={{ currentPassword: '', newPassword: '', confirmPassword: '' }}
      validationSchema={changePasswordSchema}
      onSubmit={async (values, helpers) => {
        helpers.setStatus(undefined)
        try {
          await changePassword(values.currentPassword, values.newPassword)
          helpers.resetForm()
          onChanged?.()
        } catch (error) {
          showFormError(error, values, helpers)
        }
      }}
    >
      {({ isSubmitting, status }) => (
        <Form noValidate className="space-y-4">
          <FormField
            name="currentPassword"
            label="Current password"
            type="password"
            autoComplete="current-password"
          />
          <FormField
            name="newPassword"
            label="New password"
            type="password"
            autoComplete="new-password"
            hint="At least 8 characters."
          />
          <FormField
            name="confirmPassword"
            label="New password again"
            type="password"
            autoComplete="new-password"
          />
          <ErrorMessage>{status}</ErrorMessage>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Changing…' : 'Change password'}
          </Button>
        </Form>
      )}
    </Formik>
  )
}
