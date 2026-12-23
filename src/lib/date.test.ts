import { expect, it } from 'vitest'
import { addDays, formatDateTime, formatDay, formatWeekday, isToday, today } from './date'

it('shows times in Sri Lanka time', () => {
  expect(formatDateTime('2026-12-23T19:00:00Z')).toBe('24 Dec 2026, 00:30')
})

it('ends the day at midnight in Sri Lanka', () => {
  // 23:50 in Sri Lanka
  const paidAt = '2026-12-23T18:20:00Z'
  expect(isToday(paidAt, new Date('2026-12-23T18:29:59Z'))).toBe(true)
  expect(isToday(paidAt, new Date('2026-12-23T18:35:00Z'))).toBe(false)
})

it('handles business days', () => {
  expect(today(new Date('2026-12-31T18:30:00Z'))).toBe('2027-01-01')
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  expect(formatDay('2026-12-23')).toBe('23 Dec 2026')
  expect(formatWeekday('2026-12-23')).toBe('Wed 23 Dec')
})
