import type { PrintJob } from './print'

export type PaymentMethod = 'CASH' | 'CARD'

export type Payment = {
  method: PaymentMethod
  amount: string
  /** Null for a card */
  cashReceived: string | null
  /** Null for a card */
  changeGiven: string | null
  cardReference: string | null
  receivedBy: string
  paidAt: string
}

/** What staff give back by hand */
export type Refund = {
  method: PaymentMethod
  amount: string
  reason: string
  voidedBy: string
  approvedBy: string
  voidedAt: string
}

export type Bill = {
  number: number
  /** The order changed since the bill was last printed */
  outdated: boolean
  lastPrint: PrintJob
  /** Null until the order is paid */
  payment: Payment | null
  /** Null unless the order was voided */
  refund: Refund | null
}
