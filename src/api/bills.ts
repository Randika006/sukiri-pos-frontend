import type { Bill, PaymentMethod } from '@/types/bill'
import type { Approval, Order } from '@/types/order'
import { apiClient } from './client'

export type NewPayment = {
  requestKey: string
  method: PaymentMethod
  /** The total on screen, in case another till changed the order */
  expectedTotal: string
  cashReceived?: string
  cardReference?: string
  /** For takeaway: also sends what the kitchen does not have yet. Both happen, or neither. */
  sendToKitchen?: true
}

export type OrderVoid = { requestKey: string; reason: string; approval?: Approval }

/** @returns null when the order has no bill yet */
export async function getBill(orderId: number): Promise<Bill | null> {
  return (await apiClient.get<Bill | ''>(`/orders/${orderId}/bill`)).data || null
}

/** The bill as it would print now. Nothing is printed or saved. */
export async function previewBill(orderId: number): Promise<string> {
  return (await apiClient.get<{ content: string }>(`/orders/${orderId}/bill/preview`)).data.content
}

export async function printBill(orderId: number): Promise<Bill> {
  return (await apiClient.post<Bill>(`/orders/${orderId}/bill/print`)).data
}

export async function payOrder(orderId: number, payment: NewPayment): Promise<Order> {
  return (await apiClient.post<Order>(`/orders/${orderId}/payment`, payment)).data
}

export async function voidOrder(orderId: number, request: OrderVoid): Promise<Order> {
  return (await apiClient.post<Order>(`/orders/${orderId}/void`, request)).data
}
