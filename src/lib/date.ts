const dateTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Colombo',
})

/** A time from the API, which is in UTC, shown in Sri Lanka time */
export function formatDateTime(instant: string): string {
  return dateTime.format(new Date(instant))
}
