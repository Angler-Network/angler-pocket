const MONTH_START = 5
const DAY_END = 10
const MINUTE_START = 11
const MINUTE_END = 16

/** The time of day of an instant in UTC, the same on every phone: "18:05 UTC". */
export function formatUtcClock(ms: number): string {
  return `${new Date(ms).toISOString().slice(MINUTE_START, MINUTE_END)} UTC`
}

/** The moment of an article in UTC with its date, the same on every phone: "2026-12-13 14:05 UTC". */
export function formatUtcMoment(iso: string): string {
  return `${new Date(iso).toISOString().slice(0, MINUTE_END).replace('T', ' ')} UTC`
}

/**
 * The window of a move in UTC, as short as it can be: "from 03:00 to 03:17 UTC" within one day, and with the month and the
 * day on both ends when the window crosses midnight: "from 12-13 21:59 to 12-14 03:17 UTC".
 */
export function formatUtcWindow(startIso: string, endIso: string): string {
  const start = new Date(startIso).toISOString()
  const end = new Date(endIso).toISOString()
  const sameDay = start.slice(0, DAY_END) === end.slice(0, DAY_END)
  const clock = (iso: string) =>
    sameDay
      ? iso.slice(MINUTE_START, MINUTE_END)
      : `${iso.slice(MONTH_START, DAY_END)} ${iso.slice(MINUTE_START, MINUTE_END)}`
  return `from ${clock(start)} to ${clock(end)} UTC`
}
