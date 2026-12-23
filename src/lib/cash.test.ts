import { describe, expect, it } from 'vitest'
import { changeDue, describeDifference, totalOf, usualNotesFor } from './cash'

describe('payment in cash', () => {
  it('works out the change exactly', () => {
    expect(changeDue('4555.98', '5000')).toBe('444.02')
    expect(changeDue('0.30', '0.3')).toBe('0.00')
    expect(['4555.97', '', 'abc', '1.234'].map((received) => changeDue('4555.98', received))).toEqual(
      Array(4).fill(undefined),
    )
  })

  it('suggests the exact amount and common notes, each once', () => {
    expect(usualNotesFor('4555.98')).toEqual(['4555.98', '4600.00', '5000.00'])
    expect(usualNotesFor('1000.00')).toEqual(['1000.00', '5000.00'])
  })
})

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
