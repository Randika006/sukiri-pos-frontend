import type { Kot, PrintJob } from '@/types/kot'
import { apiClient } from './client'

export async function listKots(orderId: number): Promise<Kot[]> {
  return (await apiClient.get<Kot[]>(`/orders/${orderId}/kots`)).data
}

export async function reprintKot(kotId: number): Promise<PrintJob> {
  return (await apiClient.post<PrintJob>(`/kots/${kotId}/reprint`)).data
}
