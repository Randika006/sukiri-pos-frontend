import type { Kot } from '@/types/kot'
import type { PrintJob } from '@/types/print'
import { apiClient } from './client'

export async function listKots(orderId: number): Promise<Kot[]> {
  return (await apiClient.get<Kot[]>(`/orders/${orderId}/kots`)).data
}

export async function reprintKot(kotId: number): Promise<PrintJob> {
  return (await apiClient.post<PrintJob>(`/kots/${kotId}/reprint`)).data
}
