import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/api/settings'

const settingsKey = ['settings']

/** Loaded afresh by each screen that opens, and left alone while the settings are being edited. */
export function useSettings() {
  return useQuery({
    queryKey: settingsKey,
    queryFn: api.getSettings,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

export function useUpdateSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.updateSettings,
    onSuccess: (saved) => queryClient.setQueryData(settingsKey, saved),
  })
}
