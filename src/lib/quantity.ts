import type { Unit } from '@/types/stock'
import { formatMoney } from './money'

export const unitSymbols: Record<Unit, string> = { GRAM: 'g', MILLILITRE: 'ml', PIECE: 'pcs' }

const DECIMAL = /^(-?)(\d+)(?:\.(\d+))?$/

/** Reads "-1.5" as whole steps of 1/10^places, so that no floating-point number is involved. */
export function toSteps(value: string, places: number): bigint {
  const match = DECIMAL.exec(value)
  if (!match || (match[3] ?? '').length > places) {
    throw new Error(`Not a number with up to ${places} decimals: "${value}"`)
  }
  const [, sign, whole, decimals = ''] = match
  const steps = BigInt(whole + decimals.padEnd(places, '0'))
  return sign ? -steps : steps
}

export function fromSteps(steps: bigint, places: number): string {
  const digits = (steps < 0n ? -steps : steps).toString().padStart(places + 1, '0')
  return `${steps < 0n ? '-' : ''}${digits.slice(0, -places)}.${digits.slice(-places)}`
}

/** "1500.000" as "1500", for editing in a form */
export function plainQuantity(quantity: string): string {
  return quantity.includes('.') ? quantity.replace(/\.?0+$/, '') : quantity
}

/** "1500.000" as "1,500 g" */
export function formatQuantity(quantity: string, unit: Unit): string {
  const [whole, decimals] = plainQuantity(quantity).split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ',')
  return `${grouped}${decimals ? `.${decimals}` : ''} ${unitSymbols[unit]}`
}

export function addQuantities(a: string, b: string): string {
  return fromSteps(toSteps(a, 3) + toSteps(b, 3), 3)
}

export function isZero(value: string): boolean {
  return /^-?0*\.?0*$/.test(value)
}

/** The cost of one gram is too small to read, so it is shown for a kilogram or litre. */
export function formatUnitCost(unitCost: string, unit: Unit): { cost: string; per: string } {
  const micro = toSteps(unitCost, 6)
  const perPiece = unit === 'PIECE'
  // 1 cent is 10,000 millionths of a rupee.
  const cents = perPiece ? (micro + 5_000n) / 10_000n : (micro + 5n) / 10n
  const per = { GRAM: 'kg', MILLILITRE: 'litre', PIECE: 'piece' }[unit]
  return { cost: formatMoney(fromSteps(cents, 2)), per: `per ${per}` }
}
