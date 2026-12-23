import { Field, Form, Formik } from 'formik'
import { useId } from 'react'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { FormField } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { useCreateUser, useUpdateUser } from '@/hooks/useUsers'
import { showFormError } from '@/lib/form-errors'
import type { Role, User } from '@/types/auth'
import { editUserSchema, newUserSchema } from '@/validation/user'
import { roleNames } from './roles'

type UserDialogProps = {
  /** Left out when adding a user */
  user?: User
  onClose: () => void
  onSaved: (message: string) => void
}

type Values = {
  fullName: string
  username: string
  role: Role
  password: string
  active: boolean
}

export function UserDialog({ user, onClose, onSaved }: UserDialogProps) {
  const id = useId()
  const createUser = useCreateUser()
  const updateUser = useUpdateUser()

  const initialValues: Values = {
    fullName: user?.fullName ?? '',
    username: user?.username ?? '',
    role: user?.role ?? 'CASHIER',
    password: '',
    active: user?.active ?? true,
  }

  async function save({ fullName, username, role, password, active }: Values) {
    const name = fullName.trim()
    if (user) {
      await updateUser.mutateAsync({
        id: user.id,
        changes: { fullName: name, role, active, version: user.version },
      })
      onSaved(`${name} was saved.`)
    } else {
      await createUser.mutateAsync({ fullName: name, username: username.trim(), role, password })
      onSaved(`${name} was added. Give them the username and temporary password.`)
    }
  }

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={user ? editUserSchema : newUserSchema}
      onSubmit={async (values, helpers) => {
        helpers.setStatus(undefined)
        try {
          await save(values)
        } catch (error) {
          showFormError(error, values, helpers)
        }
      }}
    >
      {({ isSubmitting, status, values, setFieldValue }) => (
        <Dialog open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{user ? `Edit ${user.fullName}` : 'Add user'}</DialogTitle>
              <DialogDescription>
                {user
                  ? `Username: ${user.username}. It cannot be changed.`
                  : 'They choose their own password when they first log in.'}
              </DialogDescription>
            </DialogHeader>
            <Form noValidate className="space-y-4">
              <FormField name="fullName" label="Full name" autoComplete="off" />
              {!user && <FormField name="username" label="Username" autoComplete="off" autoCapitalize="none" />}
              <div className="space-y-2">
                <Label htmlFor={`${id}-role`}>Role</Label>
                <Field as={NativeSelect} id={`${id}-role`} name="role" className="w-full">
                  {Object.entries(roleNames).map(([role, name]) => (
                    <NativeSelectOption key={role} value={role}>
                      {name}
                    </NativeSelectOption>
                  ))}
                </Field>
                <p className="text-sm text-muted-foreground">
                  {values.role === 'ADMIN'
                    ? 'Can do everything, including seeing profit and managing users.'
                    : 'Can take orders and payments.'}
                </p>
              </div>
              {user ? (
                <div className="space-y-2">
                  <div className="flex min-h-11 items-center justify-between gap-4">
                    <Label htmlFor={`${id}-active`}>Can log in</Label>
                    <Switch
                      id={`${id}-active`}
                      checked={values.active}
                      onCheckedChange={(active) => setFieldValue('active', active)}
                    />
                  </div>
                  {user.active && !values.active && (
                    <p className="text-sm">
                      Saving logs {user.fullName} out at once. Their past records are kept.
                    </p>
                  )}
                </div>
              ) : (
                <FormField
                  name="password"
                  label="Temporary password"
                  autoComplete="off"
                  hint="At least 8 characters. You can see it, so that you can pass it on."
                />
              )}
              <ErrorMessage>{status}</ErrorMessage>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving…' : user ? 'Save' : 'Add user'}
                </Button>
              </div>
            </Form>
          </DialogContent>
        </Dialog>
      )}
    </Formik>
  )
}
