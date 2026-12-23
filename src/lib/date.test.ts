import { expect, it } from 'vitest'
import { formatDateTime } from './date'

it('shows times in Sri Lanka time', () => {
  expect(formatDateTime('2026-12-23T19:00:00Z')).toBe('24 Dec 2026, 00:30')
})
