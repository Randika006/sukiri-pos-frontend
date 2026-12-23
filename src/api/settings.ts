import type { Settings } from '@/types/settings'
import { apiClient } from './client'

export async function getSettings(): Promise<Settings> {
  return (await apiClient.get<Settings>('/settings')).data
}

export async function updateSettings(settings: Settings): Promise<Settings> {
  return (await apiClient.put<Settings>('/settings', settings)).data
}
