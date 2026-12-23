import { useQuery } from '@tanstack/react-query'
import { listKots, reprintKot } from '@/api/kots'
import { isPrinting } from '@/types/print'
import { useSave } from './useSave'

export const kotsKey = ['kots']

/** Asks again every second while a ticket is still being printed. */
export function useKots(orderId: number) {
  return useQuery({
    queryKey: [...kotsKey, orderId],
    queryFn: () => listKots(orderId),
    refetchInterval: ({ state }) => (state.data?.some(({ lastPrint }) => isPrinting(lastPrint)) ? 1000 : false),
  })
}

export function useReprintKot() {
  return useSave(reprintKot, kotsKey)
}
