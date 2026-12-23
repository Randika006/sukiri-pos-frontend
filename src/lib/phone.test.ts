import { describe, expect, it } from 'vitest'
import { formatPhone, looksLikePhone } from './phone'

describe('phone numbers', () => {
  it.each([
    ['+94771234567', '077 123 4567'],
    ['+94112345678', '011 234 5678'],
    ['+442079460958', '+442079460958'],
  ])('shows %s as %s', (phone, expected) => {
    expect(formatPhone(phone)).toBe(expected)
  })

  it('tells numbers from names', () => {
    expect(['077', '+94 77-123', '(011) 2'].every(looksLikePhone)).toBe(true)
    expect(['Nimal', '', '-', 'Table 5'].some(looksLikePhone)).toBe(false)
  })
})
