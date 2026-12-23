const dateTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Colombo',
})

/** A time from the API, which is in UTC, shown in Sri Lanka time */
export function formatDateTime(instant: string): string {
  return dateTime.format(new Date(instant))
}

const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' })

/** Whether a time from the API is today in Sri Lanka */
export function isToday(instant: string, now = new Date()): boolean {
  return day.format(new Date(instant)) === day.format(now)
}

/** The business day of today, such as "2026-12-23" */
export function today(now = new Date()): string {
  return day.format(now)
}

/** Business days such as "2026-12-23" have no time, so they are handled in UTC, where nothing can shift them. */
const asUtc = (date: string) => new Date(`${date}T00:00:00Z`)

export function addDays(date: string, days: number): string {
  const moved = asUtc(date)
  moved.setUTCDate(moved.getUTCDate() + days)
  return moved.toISOString().slice(0, 10)
}

const dayOnly = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })

/** "2026-12-23" as "23 Dec 2026" */
export function formatDay(date: string): string {
  return dayOnly.format(asUtc(date))
}

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "2026-12-23" as "Wed 23 Dec" */
export function formatWeekday(date: string): string {
  return weekday.format(asUtc(date)).replace(',', '')
}
