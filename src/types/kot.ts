import type { PrintJob } from './print'

export type KotType = 'NEW' | 'ADDITIONAL' | 'CANCELLED'

export type Kot = {
  /** Also the ticket number */
  id: number
  type: KotType
  createdBy: string
  createdAt: string
  /** The latest print, which may be a reprint */
  lastPrint: PrintJob
}
