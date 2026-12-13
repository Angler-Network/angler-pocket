const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

/** Short age of a news item, for example "5m ago" or "3d ago". A time in the future reads as "just now". */
export function formatTimeAgo(publishedAt: string, now: number): string {
  const elapsed = now - Date.parse(publishedAt)
  if (Number.isNaN(elapsed) || elapsed < MINUTE_MS) return 'just now'
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}m ago`
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}h ago`
  return `${Math.floor(elapsed / DAY_MS)}d ago`
}

/** The age of a row in a dense list, as Angler News prints it: "now", "8m", "3h", "2d". */
export function formatAge(publishedAt: string, now: number): string {
  const elapsed = now - Date.parse(publishedAt)
  if (Number.isNaN(elapsed) || elapsed < MINUTE_MS) return 'now'
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}m`
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}h`
  return `${Math.floor(elapsed / DAY_MS)}d`
}

/** The line under a story headline, for example "Reuters · 5m ago". A story without a source shows only its age. */
export function formatSourceAge(source: string | null, publishedAt: string, now: number): string {
  return [source, formatTimeAgo(publishedAt, now)].filter((part) => part !== null).join(' · ')
}
