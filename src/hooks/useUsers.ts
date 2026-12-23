import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createUser, listUsers, resetPassword, updateUser, type NewUser, type UserChanges } from '@/api/users'

const usersKey = ['users']

export function useUsers() {
  return useQuery({ queryKey: usersKey, queryFn: listUsers })
}

function useUserMutation<Input>(mutationFn: (input: Input) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    // After a failure too: the list may be out of date, which is why the server refused.
    onSettled: () => queryClient.invalidateQueries({ queryKey: usersKey }),
  })
}

export function useCreateUser() {
  return useUserMutation((user: NewUser) => createUser(user))
}

export function useUpdateUser() {
  return useUserMutation(({ id, changes }: { id: number; changes: UserChanges }) => updateUser(id, changes))
}

export function useResetPassword() {
  return useUserMutation(({ id, password }: { id: number; password: string }) => resetPassword(id, password))
}
