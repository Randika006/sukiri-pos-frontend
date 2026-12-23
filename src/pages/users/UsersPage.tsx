import { useState } from 'react'
import { toApiError } from '@/api/errors'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useCurrentUser } from '@/context/auth-context'
import { useUsers } from '@/hooks/useUsers'
import type { User } from '@/types/auth'
import { ResetPasswordDialog } from './ResetPasswordDialog'
import { UserDialog } from './UserDialog'
import { roleNames } from './roles'

type OpenDialog = { kind: 'add' } | { kind: 'edit' | 'reset'; user: User }

export function UsersPage() {
  const currentUser = useCurrentUser()
  const users = useUsers()
  const [dialog, setDialog] = useState<OpenDialog>()
  const [message, setMessage] = useState('')

  function open(next: OpenDialog) {
    setMessage('')
    setDialog(next)
  }

  function done(text: string) {
    setDialog(undefined)
    setMessage(text)
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Users</h1>
        <Button onClick={() => open({ kind: 'add' })}>Add user</Button>
      </div>
      <p role="status" className="text-primary empty:hidden">
        {message}
      </p>

      {users.isPending && <p className="text-muted-foreground">Loading users…</p>}
      {users.isError && (
        <div className="space-y-4">
          <ErrorMessage>{toApiError(users.error).message}</ErrorMessage>
          <Button variant="outline" onClick={() => users.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {users.data && (
        <Table className="fold-rows">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.data.map((user) => (
              <TableRow key={user.id} className={user.active ? undefined : 'text-muted-foreground'}>
                <TableCell className="font-medium">
                  {user.fullName}
                  {user.id === currentUser.id && ' (you)'}
                </TableCell>
                <TableCell data-label="Username">{user.username}</TableCell>
                <TableCell data-label="Role">{roleNames[user.role]}</TableCell>
                <TableCell>
                  <Badge variant={user.active ? 'secondary' : 'outline'}>
                    {user.active ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      aria-label={`Edit ${user.fullName}`}
                      onClick={() => open({ kind: 'edit', user })}
                    >
                      Edit
                    </Button>
                    {user.id !== currentUser.id && (
                      <Button
                        variant="outline"
                        aria-label={`Reset password of ${user.fullName}`}
                        onClick={() => open({ kind: 'reset', user })}
                      >
                        Reset password
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {dialog?.kind === 'add' && <UserDialog onClose={() => setDialog(undefined)} onSaved={done} />}
      {dialog?.kind === 'edit' && (
        <UserDialog user={dialog.user} onClose={() => setDialog(undefined)} onSaved={done} />
      )}
      {dialog?.kind === 'reset' && (
        <ResetPasswordDialog user={dialog.user} onClose={() => setDialog(undefined)} onSaved={done} />
      )}
    </section>
  )
}
