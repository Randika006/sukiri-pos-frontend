import type { PageOf } from '@/types/api'
import type { PrintJob } from '@/types/print'
import type { CashMovementType, Shift, ShiftSummary } from '@/types/shift'
import { apiClient } from './client'

/** `requestKey` identifies one movement. Sending the same key again never counts it twice. */
export type NewCashMovement = { requestKey: string; type: CashMovementType; amount: string; reason: string }

/** The count is sent first. A reason follows only if there is a difference. */
export type ShiftClosing = { countedCash: string } | { reason: string }

/** @returns null when the user has no open shift */
export async function getCurrentShift(): Promise<Shift | null> {
  return (await apiClient.get<Shift | ''>('/shifts/current')).data || null
}

export async function getShift(id: number): Promise<Shift> {
  return (await apiClient.get<Shift>(`/shifts/${id}`)).data
}

export async function listShifts(page: number): Promise<PageOf<ShiftSummary>> {
  return (await apiClient.get<PageOf<ShiftSummary>>('/shifts', { params: { page } })).data
}

export async function openShift(openingFloat: string): Promise<Shift> {
  return (await apiClient.post<Shift>('/shifts', { openingFloat })).data
}

export async function addCashMovement(id: number, movement: NewCashMovement): Promise<Shift> {
  return (await apiClient.post<Shift>(`/shifts/${id}/movements`, movement)).data
}

export async function closeShift(id: number, closing: ShiftClosing): Promise<Shift> {
  return (await apiClient.post<Shift>(`/shifts/${id}/close`, closing)).data
}

export async function reprintShiftReport(id: number): Promise<PrintJob> {
  return (await apiClient.post<PrintJob>(`/shifts/${id}/report/print`)).data
}
