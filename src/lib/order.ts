import type { OrderStatus, OrderSummary } from '@/types/order'

/** 123 as "000123", as printed on tickets and bills */
export function formatOrderNumber(id: number): string {
  return String(id).padStart(6, '0')
}

export const orderStatusNames: Record<OrderStatus, string> = {
  DRAFT: 'Not sent',
  SENT: 'In the kitchen',
  PAID: 'Paid',
  CANCELLED: 'Cancelled',
  VOIDED: 'Voided',
}

export function isOpen(status: OrderStatus): boolean {
  return status === 'DRAFT' || status === 'SENT'
}

export function orderPlace({ orderType, tableRef }: Pick<OrderSummary, 'orderType' | 'tableRef'>): string {
  if (orderType === 'TAKEAWAY') {
    return 'Takeaway'
  }
  return tableRef ? `Dine-in, table ${tableRef}` : 'Dine-in'
}
