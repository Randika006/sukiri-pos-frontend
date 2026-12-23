import { keepPreviousData, useQuery } from '@tanstack/react-query'
import * as api from '@/api/customers'
import { useSave } from './useSave'

const customersKey = ['customers']

export function useCustomers(search: api.CustomerSearch) {
  return useQuery({
    queryKey: [...customersKey, search],
    queryFn: () => api.searchCustomers(search),
    placeholderData: keepPreviousData,
  })
}

/** @param id left out for a walk-in, when nothing is loaded */
export function useCustomer(id: number | undefined) {
  return useQuery({ queryKey: [...customersKey, 'one', id], queryFn: () => api.getCustomer(id!), enabled: id !== undefined })
}

export function useCreateCustomer() {
  return useSave(api.createCustomer, customersKey)
}

export function useUpdateCustomer() {
  return useSave(api.updateCustomer, customersKey)
}
