import { formatMoney } from './money'
import { isZero } from './quantity'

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
