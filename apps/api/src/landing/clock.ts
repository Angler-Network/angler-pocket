import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from '../core/time'

/** "Fri": the weekday of an instant on the clock of `timeZone`. */
export function weekdayIn(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(new Date(iso))
}

/** "9:30 AM": the time of an instant on the clock of `timeZone`. */
export function timeIn(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(iso))
}

/** "Saturday, December 13": the day of an instant on the clock of `timeZone`, as a lock screen writes it. */
export function longDayIn(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone }).format(
    new Date(iso),
  )
}

/** "2d 17h", "3h 12m", "12m", "<1m": the time left, as the Markets header of the app counts it. */
export function formatCountdown(ms: number): string {
  if (ms < MS_PER_MINUTE) return '<1m'
  const days = Math.floor(ms / MS_PER_DAY)
  const hours = Math.floor((ms % MS_PER_DAY) / MS_PER_HOUR)
  const minutes = Math.floor((ms % MS_PER_HOUR) / MS_PER_MINUTE)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}
