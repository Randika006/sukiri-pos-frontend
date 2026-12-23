import { expect, it } from 'vitest'
import { formatDateTime, isToday } from './date'

it('shows times in Sri Lanka time', () => {
  expect(formatDateTime('2026-12-23T19:00:00Z')).toBe('24 Dec 2026, 00:30')
})

it('ends the day at midnight in Sri Lanka', () => {
  // 23:50 in Sri Lanka
  const paidAt = '2026-12-23T18:20:00Z'
  expect(isToday(paidAt, new Date('2026-12-23T18:29:59Z'))).toBe(true)
  expect(isToday(paidAt, new Date('2026-12-23T18:35:00Z'))).toBe(false)
})
