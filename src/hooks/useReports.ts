import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import * as api from '@/api/reports'
import { isPrinting, type PrintJob } from '@/types/print'
import type { ReportPeriod } from '@/types/report'
import { ingredientsKey } from './useStock'

/** Reloads with the ingredients, whenever stock may have changed. */
export function useLowStock() {
  return useQuery({ queryKey: [...ingredientsKey, 'low'], queryFn: api.listLowStock })
}

export function useRevenueReport(period: ReportPeriod, date: string) {
  return useQuery({
    queryKey: ['reports', 'revenue', period, date],
    queryFn: () => api.getRevenueReport(period, date),
    placeholderData: keepPreviousData,
  })
}

export function useDayEnd(date: string) {
  return useQuery({
    queryKey: ['reports', 'day-end', date],
    queryFn: () => api.getDayEnd(date),
    placeholderData: keepPreviousData,
  })
}

/** Prints the day-end report, then follows that print until it is finished. The print of another day is not shown. */
export function usePrintDayEnd(date: string) {
  const print = useMutation({ mutationFn: (day: string) => api.printDayEnd(day) })
  const sent = print.variables === date ? print.data : undefined
  const job = useQuery({
    queryKey: ['printJobs', sent?.id],
    queryFn: () => api.getPrintJob(sent!.id),
    enabled: sent !== undefined,
    refetchInterval: ({ state }) => (isPrinting(state.data as PrintJob | undefined) ? 1000 : false),
  })
  return { print, job: job.data ?? sent }
}
