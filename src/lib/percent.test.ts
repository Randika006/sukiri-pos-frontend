import { describe, expect, it } from 'vitest'
import { percentOf } from './percent'

describe('percentOf', () => {
  it.each([
    ['5000.00', '10', '500.00'],
    ['5000.00', '12.5', '625.00'],
    ['5000.00', '0', '0.00'],
    ['0.05', '10', '0.01'],
    ['0.04', '10', '0.00'],
  ])('takes a share of %s at %s%%', (amount, percent, expected) => {
    expect(percentOf(amount, percent)).toBe(expected)
  })
})
