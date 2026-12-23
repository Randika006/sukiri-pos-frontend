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

export function useCreateCustomer() {
  return useSave(api.createCustomer, customersKey)
}

export function useUpdateCustomer() {
  return useSave(api.updateCustomer, customersKey)
}
