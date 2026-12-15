import { MINUTES_PER_HOUR, MS_PER_MINUTE } from '../../../lib/format/time-units'

/** How long after the first publication a later one came, in whole minutes: "2 h 33 min later", "41 min later". */
export function publicationGap(firstIso: string, laterIso: string): string {
  const minutes = Math.floor((Date.parse(laterIso) - Date.parse(firstIso)) / MS_PER_MINUTE)
  if (minutes <= 0) return 'in the same minute'
  const hours = Math.floor(minutes / MINUTES_PER_HOUR)
  const rest = minutes % MINUTES_PER_HOUR
  if (hours === 0) return `${rest} min later`
  return rest === 0 ? `${hours} h later` : `${hours} h ${rest} min later`
}
