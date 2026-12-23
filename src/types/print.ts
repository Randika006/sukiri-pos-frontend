/** Failed means not confirmed: the document may still have printed. */
export type PrintStatus = 'PENDING' | 'SENDING' | 'PRINTED' | 'FAILED'

export type PrintJob = {
  id: number
  status: PrintStatus
  heading: string | null
  error: string | null
  /** The text exactly as printed */
  content: string
}

export const isPrinting = (job: PrintJob | null | undefined) => job?.status === 'PENDING' || job?.status === 'SENDING'
