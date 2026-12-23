import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField, SelectField, SwitchField } from '@/components/common/FormField'
import { NativeSelectOption } from '@/components/ui/native-select'
import { useCreateUser, useUpdateUser } from '@/hooks/useUsers'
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
    <AppDialog
      title={user ? `Edit ${user.fullName}` : 'Add user'}
      description={
        user
          ? `Username: ${user.username}. It cannot be changed.`
          : 'They choose their own password when they first log in.'
      }
      onClose={onClose}
    >
      <DialogForm
        initialValues={initialValues}
        validationSchema={user ? editUserSchema : newUserSchema}
        submitLabel={user ? 'Save' : 'Add user'}
        onCancel={onClose}
        onSubmit={save}
      >
        {({ values }) => (
          <>
            <FormField name="fullName" label="Full name" hint="Printed on tickets and bills." autoComplete="off" />
            {!user && <FormField name="username" label="Username" autoComplete="off" autoCapitalize="none" />}
            <SelectField
              name="role"
              label="Role"
              hint={
                values.role === 'ADMIN'
                  ? 'Can do everything, including seeing profit and managing users.'
                  : 'Can take orders and payments.'
              }
            >
              {Object.entries(roleNames).map(([role, name]) => (
                <NativeSelectOption key={role} value={role}>
                  {name}
                </NativeSelectOption>
              ))}
            </SelectField>
            {user ? (
              <SwitchField
                name="active"
                label="Can log in"
                hint={
                  user.active && !values.active
                    ? `Saving logs ${user.fullName} out at once. Their past records are kept.`
                    : undefined
                }
              />
            ) : (
              <FormField
                name="password"
                label="Temporary password"
                autoComplete="off"
                hint="At least 8 characters. You can see it, so that you can pass it on."
              />
            )}
          </>
        )}
      </DialogForm>
    </AppDialog>
  )
}
