import { describe, expect, it } from 'vitest'
import { formatMoney, negative } from './money'

describe('formatMoney', () => {
  it.each([
    ['0.00', 'Rs. 0.00'],
    ['351.00', 'Rs. 351.00'],
    ['1200.00', 'Rs. 1,200.00'],
    ['1234567.5', 'Rs. 1,234,567.50'],
    ['1200', 'Rs. 1,200.00'],
    ['-390.00', '-Rs. 390.00'],
    ['9999999999999999.99', 'Rs. 9,999,999,999,999,999.99'],
  ])('formats %s as %s', (amount, expected) => {
    expect(formatMoney(amount)).toBe(expected)
  })

  it.each(['', 'abc', '1,200.00', '1.234', '1e3'])('rejects "%s"', (amount) => {
    expect(() => formatMoney(amount)).toThrow('Not a money amount')
  })
})

it('shows what is taken off as negative, but not zero', () => {
  expect(negative('390.00')).toBe('-390.00')
  expect(negative('0.00')).toBe('0.00')
})
