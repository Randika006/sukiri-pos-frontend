import type { PageOf } from '@/types/api'
import type { Customer } from '@/types/customer'
import { apiClient } from './client'

export type CustomerSearch = {
  /** Part of the name or phone number */
  search: string
  includeInactive: boolean
  page: number
}

export type CustomerDetails = Record<'name' | 'phone' | 'email' | 'address' | 'tin' | 'notes', string>

export async function searchCustomers(params: CustomerSearch): Promise<PageOf<Customer>> {
  return (await apiClient.get<PageOf<Customer>>('/customers', { params })).data
}

export async function getCustomer(id: number): Promise<Customer> {
  return (await apiClient.get<Customer>(`/customers/${id}`)).data
}

export async function createCustomer(customer: CustomerDetails): Promise<Customer> {
  return (await apiClient.post<Customer>('/customers', customer)).data
}

export async function updateCustomer({ id, ...changes }: Customer): Promise<Customer> {
  return (await apiClient.put<Customer>(`/customers/${id}`, changes)).data
}
