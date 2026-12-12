import type { MarketState } from '@angler-pocket/shared'

import { marketClock } from '@/config'

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
// "in 17h 26m" is one piece: a line that is too short wraps before "in", not inside the time.
const NO_BREAK_SPACE = '\u00a0'

/** The time left, to the minute and in at most two units: "2d 17h", "3h 12m", "12m", "<1m". */
export function formatCountdown(ms: number): string {
  if (ms < MINUTE_MS) return '<1m'
  const days = Math.floor(ms / DAY_MS)
  const hours = Math.floor((ms % DAY_MS) / HOUR_MS)
  const minutes = Math.floor((ms % HOUR_MS) / MINUTE_MS)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

function weekdayAt(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(new Date(iso))
}

function timeAt(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone }).format(new Date(iso))
}

function zoneNameAt(iso: string, timeZone?: string): string {
  const part = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short', timeZone })
    .formatToParts(new Date(iso))
    .find((p) => p.type === 'timeZoneName')
  return part?.value ?? ''
}

/** An instant on the clock of the exchange, for example "Mon 9:30 AM ET". */
export function formatExchangeTime(iso: string): string {
  return `${weekdayAt(iso, marketClock.timeZone)} ${timeAt(iso, marketClock.timeZone)} ${marketClock.zoneLabel}`
}

/** The same instant on the clock of the phone, or null when it reads the same there: "2:30 PM GMT" or "Tue 1:30 AM GMT+3". */
export function formatLocalTime(iso: string, localZone?: string): string | null {
  const time = timeAt(iso, localZone)
  const exchangeTime = timeAt(iso, marketClock.timeZone)
  const sameDay = weekdayAt(iso, localZone) === weekdayAt(iso, marketClock.timeZone)
  if (time === exchangeTime && sameDay) return null
  const day = sameDay ? '' : `${weekdayAt(iso, localZone)} `
  return `${day}${time} ${zoneNameAt(iso, localZone)}`.trim()
}

/** The weekday of an instant on the clock of the exchange: the close of "Fri" is 4 PM in New York, whatever the phone says. */
export function exchangeWeekday(iso: string): string {
  return weekdayAt(iso, marketClock.timeZone)
}

/**
 * How long until the feed is stale: the milliseconds to the next bell (the close of an open exchange, the open of a closed
 * one), or `retryMs` once that instant has passed and the payload still shows the old state.
 */
export function refreshDelayMs(market: MarketState, nowMs: number, retryMs: number): number {
  const left = Date.parse(market.isOpen ? market.nextCloseAt : market.nextOpenAt) - nowMs
  return left > 0 ? left : retryMs
}

export type MarketHeaderText = {
  isOpen: boolean
  title: string
  /** The next event with its countdown. */
  label: string
}

/** The next bell with a countdown: "Closes 4:00 PM ET · in 3h 12m", or "Opens Mon 9:30 AM ET (3:30 PM GMT+3) · in 2d 17h". */
function nextBellLabel(verb: 'Opens' | 'Closes', iso: string, nowMs: number, localZone?: string): string {
  // A close is today's: its weekday would only be noise.
  const exchangeTime =
    verb === 'Closes' ? `${timeAt(iso, marketClock.timeZone)} ${marketClock.zoneLabel}` : formatExchangeTime(iso)
  const local = formatLocalTime(iso, localZone)
  const left = Date.parse(iso) - nowMs
  return `${verb} ${exchangeTime}${local === null ? '' : ` (${local})`}${left > 0 ? ` · ${`in ${formatCountdown(left)}`.replaceAll(' ', NO_BREAK_SPACE)}` : ''}`
}

/** The words of the header of the Markets screen for the state of the exchange at `nowMs`. */
export function marketHeaderText(market: MarketState, nowMs: number, localZone?: string): MarketHeaderText {
  if (market.isOpen) {
    return {
      isOpen: true,
      title: 'Wall Street is open',
      label: nextBellLabel('Closes', market.nextCloseAt, nowMs, localZone),
    }
  }
  return {
    isOpen: false,
    title: 'Wall Street is closed',
    label: nextBellLabel('Opens', market.nextOpenAt, nowMs, localZone),
  }
}
