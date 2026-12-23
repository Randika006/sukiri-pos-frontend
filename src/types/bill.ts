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

export type Bill = {
  number: number
  /** The order changed since the bill was last printed */
  outdated: boolean
  lastPrint: PrintJob
  /** Null until the order is paid */
  payment: Payment | null
}
