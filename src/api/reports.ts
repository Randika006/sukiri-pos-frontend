import type { PrintJob } from '@/types/print'
import type { DayEnd, LowStock, ReportPeriod, RevenueReport } from '@/types/report'
import { apiClient } from './client'

export async function listLowStock(): Promise<LowStock[]> {
  return (await apiClient.get<LowStock[]>('/reports/low-stock')).data
}

/** @param date any day of the wanted period, such as "2026-12-23" */
export async function getRevenueReport(period: ReportPeriod, date: string): Promise<RevenueReport> {
  return (await apiClient.get<RevenueReport>('/reports/revenue', { params: { period, date } })).data
}

export async function getRevenueCsv(period: ReportPeriod, date: string): Promise<string> {
  return (await apiClient.get<string>('/reports/revenue.csv', { params: { period, date } })).data
}

export async function getDayEnd(date: string): Promise<DayEnd> {
  return (await apiClient.get<DayEnd>('/reports/day-end', { params: { date } })).data
}

export async function printDayEnd(date: string): Promise<PrintJob> {
  return (await apiClient.post<PrintJob>('/reports/day-end/print', undefined, { params: { date } })).data
}

export async function getPrintJob(id: number): Promise<PrintJob> {
  return (await apiClient.get<PrintJob>(`/print-jobs/${id}`)).data
}
