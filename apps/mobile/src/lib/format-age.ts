const MS_PER_MINUTE = 60_000
const MINUTES_PER_HOUR = 60
const HOURS_PER_DAY = 24
const MAX_RELATIVE_DAYS = 7

/** Age of a news item: "now", "5 m ago", "3 h ago", "2 d ago", and a date after a week. */
export function formatAge(publishedAt: string, now: Date): string {
  const published = new Date(publishedAt)
  const minutes = Math.floor((now.getTime() - published.getTime()) / MS_PER_MINUTE)
  if (minutes < 1) return 'now'
  if (minutes < MINUTES_PER_HOUR) return `${minutes} m ago`
  const hours = Math.floor(minutes / MINUTES_PER_HOUR)
  if (hours < HOURS_PER_DAY) return `${hours} h ago`
  const days = Math.floor(hours / HOURS_PER_DAY)
  if (days <= MAX_RELATIVE_DAYS) return `${days} d ago`
  return published.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
