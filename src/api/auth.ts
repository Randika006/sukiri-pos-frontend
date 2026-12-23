import type { Session, User } from '@/types/auth'
import { apiClient } from './client'
import { authClient, clearSession, startSession } from './session'

export async function login(username: string, password: string): Promise<User> {
  const response = await authClient.post<Session>('/auth/login', { username, password })
  return startSession(response.data)
}

export async function logout(): Promise<void> {
  await authClient.post('/auth/logout')
  clearSession()
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<User> {
  const response = await apiClient.post<Session>(
    '/auth/change-password',
    { currentPassword, newPassword },
    { withCredentials: true },
  )
  return startSession(response.data)
}
