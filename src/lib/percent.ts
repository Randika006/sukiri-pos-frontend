import { fromSteps, toSteps } from './quantity'

/** A percentage of an amount, rounded half up to the cent. No floating-point number is involved. */
export function percentOf(amount: string, percent: string): string {
  // Cents times hundredths of a percent, so 1 cent is 10,000 steps.
  return fromSteps((toSteps(amount, 2) * toSteps(percent, 2) + 5_000n) / 10_000n, 2)
}

/** "57.26" as "57.26%". Null means that there is nothing to take a percentage of. */
export function formatPercent(percent: string | null): string {
  return percent === null ? 'N/A' : `${percent}%`
}
