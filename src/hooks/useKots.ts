import { useQuery } from '@tanstack/react-query'
import { listKots, reprintKot } from '@/api/kots'
import type { Kot } from '@/types/kot'
import { useSave } from './useSave'

export const kotsKey = ['kots']

export const isPrinting = ({ lastPrint: { status } }: Kot) => status === 'PENDING' || status === 'SENDING'

/** Asks again every second while a ticket is still being printed. */
export function useKots(orderId: number) {
  return useQuery({
    queryKey: [...kotsKey, orderId],
    queryFn: () => listKots(orderId),
    refetchInterval: ({ state }) => (state.data?.some(isPrinting) ? 1000 : false),
  })
}

export function useReprintKot() {
  return useSave(reprintKot, kotsKey)
}
