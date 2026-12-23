import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/api/taxInvoices'
import { isPrinting } from '@/types/print'
import type { TaxInvoice } from '@/types/taxInvoice'

const taxInvoiceKey = (orderId: number) => ['taxInvoices', orderId]

/** Asks again every second while it is still being printed. */
export function useTaxInvoice(orderId: number) {
  return useQuery({
    queryKey: taxInvoiceKey(orderId),
    queryFn: () => api.getTaxInvoice(orderId),
    refetchInterval: ({ state }) => (isPrinting(state.data?.lastPrint) ? 1000 : false),
  })
}

function useTaxInvoiceChange<Input>(orderId: number, change: (input: Input) => Promise<TaxInvoice>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: change,
    onSuccess: (invoice) => queryClient.setQueryData(taxInvoiceKey(orderId), invoice),
  })
}

export function useIssueTaxInvoice(orderId: number) {
  return useTaxInvoiceChange(orderId, (buyer: api.Buyer) => api.issueTaxInvoice(orderId, buyer))
}

export function usePrintTaxInvoice(orderId: number) {
  return useTaxInvoiceChange(orderId, () => api.printTaxInvoice(orderId))
}
