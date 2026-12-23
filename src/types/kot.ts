export type KotType = 'NEW' | 'ADDITIONAL' | 'CANCELLED'

/** Failed means not confirmed: the ticket may still have printed. */
export type PrintStatus = 'PENDING' | 'SENDING' | 'PRINTED' | 'FAILED'

export type PrintJob = {
  id: number
  status: PrintStatus
  heading: string | null
  error: string | null
  /** The text exactly as printed */
  content: string
}

export type Kot = {
  /** Also the ticket number */
  id: number
  type: KotType
  createdBy: string
  createdAt: string
  /** The latest print, which may be a reprint */
  lastPrint: PrintJob
}
