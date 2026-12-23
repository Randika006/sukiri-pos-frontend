import type { Shift } from '@/types/shift'

/** Whether money can be taken or given back now (SHF-01, SHF-08) */
export const isReady = (shift: Shift | null | undefined) => shift?.status === 'OPEN' && !shift.overdue
