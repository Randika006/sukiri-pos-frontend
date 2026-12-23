import type { Role, User } from '@/types/auth'
import { apiClient } from './client'

export type NewUser = {
  username: string
  fullName: string
  role: Role
  password: string
}

export type UserChanges = Pick<User, 'fullName' | 'role' | 'active' | 'version'>

export async function listUsers(): Promise<User[]> {
  return (await apiClient.get<User[]>('/users')).data
}

export async function createUser(user: NewUser): Promise<User> {
  return (await apiClient.post<User>('/users', user)).data
}

export async function updateUser(id: number, changes: UserChanges): Promise<User> {
  return (await apiClient.put<User>(`/users/${id}`, changes)).data
}

export async function resetPassword(id: number, password: string): Promise<User> {
  return (await apiClient.put<User>(`/users/${id}/password`, { password })).data
}
