import { describe, expect, it } from 'vitest'
import { describeDifference, totalOf } from './cash'

describe('drawer cash', () => {
  it('adds up notes and coins', () => {
    expect(totalOf({ 5000: '2', 2000: '1', 20: '3', 1: '' })).toBe('12060.00')
    expect(totalOf({})).toBe('0.00')
  })

  it.each([
    ['0.00', 'Exact'],
    ['-55.98', 'Rs. 55.98 short'],
    ['1200.00', 'Rs. 1,200.00 over'],
  ])('describes a difference of %s as %s', (difference, expected) => {
    expect(describeDifference(difference)).toBe(expected)
  })
})
