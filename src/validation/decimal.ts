import * as yup from 'yup'
import { isZero } from '@/lib/quantity'

/** Amounts stay text all the way to the server, so they are checked as text too. */
function decimal(wholeDigits: number, decimals: number, hint: string) {
  const pattern = new RegExp(`^\\d{1,${wholeDigits}}(\\.\\d{1,${decimals}})?$`)
  return yup.string().trim().matches(pattern, { message: hint, excludeEmptyString: true })
}

export const money = () => decimal(10, 2, 'Enter an amount in rupees such as 1200 or 1200.50, without commas or a minus sign.')

/** For a drawer: far more than one holds, and what the server accepts */
export const cash = () =>
  money().test('most', 'Enter at most Rs. 99,999,999.99.', (value) => !value || value.trim().split('.')[0].length <= 8)

export const quantity = () => decimal(11, 3, 'Enter a number such as 1500 or 0.5, without commas or a minus sign.')

export const percent = () => {
  const hint = 'Enter a percentage from 0 to 100, with up to 2 decimals.'
  return decimal(3, 2, hint).test('at-most-100', hint, (value) => !value || Number(value) <= 100)
}

export function aboveZero(value: string | undefined) {
  return !value || !isZero(value)
}
