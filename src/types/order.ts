export type OrderType = 'DINE_IN' | 'TAKEAWAY'
export type OrderStatus = 'DRAFT' | 'SENT' | 'PAID' | 'CANCELLED' | 'VOIDED'
export type OrderLineStatus = 'PENDING' | 'SENT' | 'CANCELLED'
export type DiscountType = 'PERCENT' | 'AMOUNT'

export type OrderDiscount = {
  type: DiscountType
  value: string
  /** In rupees */
  amount: string
  reason: string | null
  givenBy: string
  approvedBy: string | null
}

export type OrderLine = {
  id: number
  itemId: number
  itemName: string
  unitPrice: string
  quantity: number
  notes: string | null
  status: OrderLineStatus
  discount: OrderDiscount | null
  /** After the line's own discount */
  lineTotal: string
}

export type OrderCustomer = { id: number; name: string; phone: string }

/** All totals come from the server. */
export type Order = {
  /** Also the order number */
  id: number
  orderType: OrderType
  tableRef: string | null
  /** Null for a walk-in */
  customer: OrderCustomer | null
  status: OrderStatus
  lines: OrderLine[]
  discount: OrderDiscount | null
  grossSubtotal: string
  lineDiscountTotal: string
  orderDiscountAmount: string
  netSubtotal: string
  /** "0.00" when the order has no service charge */
  serviceChargeRate: string
  serviceCharge: string
  /** "0.00" when the order has no VAT */
  vatRate: string
  vat: string
  total: string
  pricesIncludeServiceCharge: boolean
  pricesIncludeVat: boolean
  cancelReason: string | null
  createdBy: string
  createdAt: string
}

export type OrderSummary = Pick<Order, 'id' | 'orderType' | 'tableRef' | 'status' | 'total' | 'createdBy' | 'createdAt'> & {
  customerName: string | null
  /** Still open from an earlier day */
  overdue: boolean
}

/** An admin's own details, sent with the one action they approve */
export type Approval = { username: string; password: string }
