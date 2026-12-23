import type { PageOf } from '@/types/api'
import type { Approval, DiscountType, Order, OrderLine, OrderStatus, OrderSummary, OrderType } from '@/types/order'
import { apiClient } from './client'

export type NewOrder = {
  /** Sending the same key again gives the same order. */
  requestKey: string
  orderType: OrderType
  tableRef: string
  customerId: number | null
  lines: { itemId: number; quantity: number }[]
}

/** Without a type and value, the discount is removed. */
export type DiscountChange = { type?: DiscountType; value?: string; reason?: string }

export type OrderSearch = {
  number?: string
  status?: OrderStatus
  open?: boolean
  /** Such as "2026-12-23" */
  date?: string
  customerId?: number
  page: number
}

export type CustomerOrders = { totalSpent: string; orders: PageOf<OrderSummary> }

const change = async (request: Promise<{ data: Order }>) => (await request).data

export async function searchOrders(params: OrderSearch): Promise<PageOf<OrderSummary>> {
  return (await apiClient.get<PageOf<OrderSummary>>('/orders', { params })).data
}

export async function listCustomerOrders(customerId: number, page: number): Promise<CustomerOrders> {
  return (await apiClient.get<CustomerOrders>(`/customers/${customerId}/orders`, { params: { page } })).data
}

export const getOrder = (id: number) => change(apiClient.get(`/orders/${id}`))

export const createOrder = (order: NewOrder) => change(apiClient.post('/orders', order))

/** @returns null when no order was saved with this key */
export async function findOrderByKey(requestKey: string): Promise<Order | null> {
  return (await apiClient.get<Order | ''>(`/orders/by-key/${requestKey}`)).data || null
}

/** What the screen showed. The server refuses the change with STALE_DATA if another till changed it since. */
type Details = { tableRef: string | null; customerId: number | null }
export type LineBefore = Pick<OrderLine, 'quantity' | 'notes'>

export const updateOrderDetails = (id: number, details: Details & { before: Details }) =>
  change(apiClient.patch(`/orders/${id}`, details))

export const addOrderLine = (id: number, line: { requestKey: string; itemId: number; quantity: number }) =>
  change(apiClient.post(`/orders/${id}/lines`, line))

export const updateOrderLine = (
  id: number,
  lineId: number,
  line: { quantity: number; notes: string; before: LineBefore; approval?: Approval },
) => change(apiClient.put(`/orders/${id}/lines/${lineId}`, line))

export const removeOrderLine = (id: number, lineId: number, approval?: Approval) =>
  change(apiClient.delete(`/orders/${id}/lines/${lineId}`, { data: { approval } }))

/** @param lineId left out for a discount on the whole order */
export const discountOrder = (id: number, lineId: number | undefined, discount: DiscountChange & { approval?: Approval }) =>
  change(apiClient.put(lineId === undefined ? `/orders/${id}/discount` : `/orders/${id}/lines/${lineId}/discount`, discount))

export const cancelOrder = (id: number, reason: string, approval?: Approval) =>
  change(apiClient.post(`/orders/${id}/cancel`, { reason, approval }))

export const cancelOrderLine = (id: number, lineId: number, reason: string, approval?: Approval) =>
  change(apiClient.post(`/orders/${id}/lines/${lineId}/cancel`, { reason, approval }))

/** @param requestKey Sending the same key again never prints or deducts stock twice. */
export const sendOrder = (id: number, requestKey: string) =>
  change(apiClient.post(`/orders/${id}/kots`, { requestKey }))
