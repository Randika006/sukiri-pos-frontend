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
