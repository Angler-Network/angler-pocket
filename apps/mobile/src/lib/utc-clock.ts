const MINUTE_START = 11
const MINUTE_END = 16

/** The time of day of an instant in UTC, the same on every phone: "18:05 UTC". */
export function formatUtcClock(ms: number): string {
  return `${new Date(ms).toISOString().slice(MINUTE_START, MINUTE_END)} UTC`
}
