import type { PrintJob } from './print'

/** Counted means that the count is saved and differs, and the reason is still missing. */
export type ShiftStatus = 'OPEN' | 'COUNTED' | 'CLOSED'

export type CashMovementType = 'IN' | 'OUT'

export type CashMovement = {
  id: number
  type: CashMovementType
  amount: string
  reason: string
  createdBy: string
  createdAt: string
}

export type ShiftResult = {
  cashSales: string
  cashIn: string
  cashOut: string
  cashRefunds: string
  expectedCash: string
  countedCash: string
  /** Such as "-55.98" when that much is missing */
  difference: string
  differenceReason: string | null
  cardSales: string
  cardRefunds: string
}

export type Shift = {
  id: number
  userName: string
  status: ShiftStatus
  /** Still open from an earlier day */
  overdue: boolean
  openingFloat: string
  openedAt: string
  movements: CashMovement[]
  /** Null until the drawer was counted, so that nobody sees the expected amount first */
  result: ShiftResult | null
  closedBy: string | null
  closedAt: string | null
  /** Null until the shift is closed */
  lastPrint: PrintJob | null
}

export type ShiftSummary = Pick<Shift, 'id' | 'userName' | 'status' | 'overdue' | 'openedAt' | 'closedAt'> & {
  difference: string | null
}
