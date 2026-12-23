const DECIMAL = /^(-?)(\d+)(?:\.(\d{1,2}))?$/

/**
 * Formats an amount from the API, such as "1200.00", as "Rs. 1,200.00".
 * It works on the text itself, so no floating-point number is involved.
 */
export function formatMoney(amount: string): string {
  const match = DECIMAL.exec(amount)
  if (!match) {
    throw new Error(`Not a money amount: "${amount}"`)
  }
  const [, sign, rupees, cents = ''] = match
  const grouped = rupees.replace(/\B(?=(\d{3})+$)/g, ',')
  return `${sign}Rs. ${grouped}.${cents.padEnd(2, '0')}`
}
