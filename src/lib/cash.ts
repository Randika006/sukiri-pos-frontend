import { formatMoney } from './money'
import { fromSteps, isZero, toSteps } from './quantity'

/** Sri Lankan notes, then coins, in rupees */
export const denominations = [5000, 2000, 1000, 500, 100, 50, 20, 10, 5, 2, 1]

/** The value of a counted drawer, such as { 5000: '2', 20: '3' } as "10060.00". Whole rupees, so it is exact. */
export function totalOf(counts: Partial<Record<number, string>>): string {
  const rupees = denominations.reduce((sum, value) => sum + BigInt(value) * BigInt(counts[value] || '0'), 0n)
  return `${rupees}.00`
}

/** "-55.98" as "Rs. 55.98 short" */
export function describeDifference(difference: string): string {
  if (isZero(difference)) {
    return 'Exact'
  }
  return difference.startsWith('-')
    ? `${formatMoney(difference.slice(1))} short`
    : `${formatMoney(difference)} over`
}

/** The change for the cash received, or undefined while that is not an amount or not enough. A preview only. */
export function changeDue(total: string, received: string): string | undefined {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(received)) {
    return undefined
  }
  const change = toSteps(received, 2) - toSteps(total, 2)
  return change < 0n ? undefined : fromSteps(change, 2)
}

/** The exact total, then what customers usually hand over: the total rounded up to common notes */
export function usualNotesFor(total: string): string[] {
  const cents = toSteps(total, 2)
  const amounts = [100n, 500n, 1000n, 5000n].map((note) => {
    const step = note * 100n
    return fromSteps(((cents + step - 1n) / step) * step, 2)
  })
  return [...new Set([total, ...amounts])]
}
