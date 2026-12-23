// Dates here are plain YYYY-MM-DD strings. Working in UTC keeps them the same day everywhere.

export function addDays(date: string, days: number) {
  const result = new Date(`${date}T00:00:00Z`)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}

/** For the top bar, as in "Thursday, 15 Jan 2026". */
export function formatLongDay(date: string) {
  const day = new Date(`${date}T00:00:00Z`)
  return `${day.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })}, ${day.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })}`
}

export function formatDay(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
