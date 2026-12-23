import { keepPreviousData, useQuery } from '@tanstack/react-query'
import * as api from '@/api/shifts'
import { isPrinting } from '@/types/print'
import { useSave } from './useSave'

export const shiftsKey = ['shifts']

export function useCurrentShift() {
  return useQuery({ queryKey: [...shiftsKey, 'current'], queryFn: api.getCurrentShift })
}

/** Asks again every second while its report is still being printed. */
export function useShift(id: number) {
  return useQuery({
    queryKey: [...shiftsKey, id],
    queryFn: () => api.getShift(id),
    refetchInterval: ({ state }) => (isPrinting(state.data?.lastPrint) ? 1000 : false),
  })
}

export function useShifts(page: number) {
  return useQuery({
    queryKey: [...shiftsKey, 'list', page],
    queryFn: () => api.listShifts(page),
    placeholderData: keepPreviousData,
  })
}

export function useOpenShift() {
  return useSave(api.openShift, shiftsKey)
}

export function useAddCashMovement(id: number) {
  return useSave((movement: api.NewCashMovement) => api.addCashMovement(id, movement), shiftsKey)
}

export function useCloseShift(id: number) {
  return useSave((closing: api.ShiftClosing) => api.closeShift(id, closing), shiftsKey)
}

export function useReprintShiftReport() {
  return useSave(api.reprintShiftReport, shiftsKey)
}
