import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from './time-units'

/** The age as "8m", "3h" or "2d"; null when it is under a minute, or the time is in the future or not a date. */
function shortAge(publishedAt: string, now: number): string | null {
  const elapsed = now - Date.parse(publishedAt)
  if (Number.isNaN(elapsed) || elapsed < MS_PER_MINUTE) return null
  if (elapsed < MS_PER_HOUR) return `${Math.floor(elapsed / MS_PER_MINUTE)}m`
  if (elapsed < MS_PER_DAY) return `${Math.floor(elapsed / MS_PER_HOUR)}h`
  return `${Math.floor(elapsed / MS_PER_DAY)}d`
}

/** Short age of a news item, for example "5m ago" or "3d ago". A time in the future reads as "just now". */
export function formatTimeAgo(publishedAt: string, now: number): string {
  const age = shortAge(publishedAt, now)
  return age === null ? 'just now' : `${age} ago`
}

/** The age of a row in a dense list, as Angler News prints it: "now", "8m", "3h", "2d". */
export function formatAge(publishedAt: string, now: number): string {
  return shortAge(publishedAt, now) ?? 'now'
}
