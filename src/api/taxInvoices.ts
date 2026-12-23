import type { TaxInvoice } from '@/types/taxInvoice'
import { apiClient } from './client'

export type Buyer = { buyerTin: string; buyerName: string; buyerAddress: string; governmentBody: boolean }

/** @returns null when the order has none */
export async function getTaxInvoice(orderId: number): Promise<TaxInvoice | null> {
  return (await apiClient.get<TaxInvoice | ''>(`/orders/${orderId}/tax-invoice`)).data || null
}

/** Safe to repeat: an order that already has an invoice keeps it. */
export async function issueTaxInvoice(orderId: number, buyer: Buyer): Promise<TaxInvoice> {
  return (await apiClient.post<TaxInvoice>(`/orders/${orderId}/tax-invoice`, buyer)).data
}

export async function printTaxInvoice(orderId: number): Promise<TaxInvoice> {
  return (await apiClient.post<TaxInvoice>(`/orders/${orderId}/tax-invoice/print`)).data
}
