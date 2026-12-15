import type { MarketState } from '@angler-pocket/shared'

import { marketClock } from '@/config'
import {
  formatTimeOnExchange,
  formatTimeOnPhone,
  timeAt,
  weekdayAt,
  withTimeOnPhone,
} from '../../../../lib/market/exchange-time'
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from '../../../../lib/format/time-units'

// "in 17h 26m" is one piece: a line that is too short wraps before "in", not inside the time.
const NO_BREAK_SPACE = '\u00a0'

/** The time left, to the minute and in at most two units: "2d 17h", "3h 12m", "12m", "<1m". */
export function formatCountdown(ms: number): string {
  if (ms < MS_PER_MINUTE) return '<1m'
  const days = Math.floor(ms / MS_PER_DAY)
  const hours = Math.floor((ms % MS_PER_DAY) / MS_PER_HOUR)
  const minutes = Math.floor((ms % MS_PER_HOUR) / MS_PER_MINUTE)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

/** An instant on the clock of the exchange, for example "Mon 9:30 AM ET". */
export function formatExchangeTime(iso: string): string {
  return formatTimeOnExchange(iso, marketClock)
}

/** The same instant on the clock of the phone, or null when it reads the same there: "2:30 PM GMT" or "Tue 1:30 AM GMT+3". */
export function formatLocalTime(iso: string, localZone?: string): string | null {
  return formatTimeOnPhone(iso, marketClock, localZone)
}

/** The weekday of an instant on the clock of the exchange: the close of "Fri" is 4 PM in New York, whatever the phone says. */
export function exchangeWeekday(iso: string): string {
  return weekdayAt(iso, marketClock.timeZone)
}

/** "Solana price since Fri close": the reference of the move on the board. */
export function formatSinceCloseLabel(lastCloseAt: string): string {
  return `Solana price since ${exchangeWeekday(lastCloseAt)} close`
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
  /** Open or closed, for the status pill; null when there is no market state to name (an empty or failed feed). */
  isOpen: boolean | null
  title: string
  /** After the pill: the next bell with its countdown. */
  label: string
}

/**
 * The next bell, countdown first: "opens in 2d 17h · Mon 9:30 AM ET" or "closes in 3h 12m · 4:00 PM ET". It follows the
 * status pill, so it starts in lower case. The countdown reads the same in every zone, so the time of the phone is added
 * only when there is none (a recorded state, past its bell): one line at 393 dp.
 */
function nextBellLabel(verb: 'opens' | 'closes', iso: string, nowMs: number, localZone?: string): string {
  // A close is today's: its weekday would only be noise.
  const exchangeTime =
    verb === 'closes' ? `${timeAt(iso, marketClock.timeZone)} ${marketClock.zoneLabel}` : formatExchangeTime(iso)
  const left = Date.parse(iso) - nowMs
  if (left <= 0) return `${verb} ${withTimeOnPhone(exchangeTime, iso, marketClock, localZone)}`
  return `${verb} ${`in ${formatCountdown(left)}`.replaceAll(' ', NO_BREAK_SPACE)} · ${exchangeTime}`
}

/** The words of the header of the Markets screen for the state of the exchange at `nowMs`. */
export function marketHeaderText(market: MarketState, nowMs: number, localZone?: string): MarketHeaderText {
  if (market.isOpen) {
    return {
      isOpen: true,
      title: 'Wall Street is open',
      label: nextBellLabel('closes', market.nextCloseAt, nowMs, localZone),
    }
  }
  return {
    isOpen: false,
    title: 'Wall Street is closed',
    label: nextBellLabel('opens', market.nextOpenAt, nowMs, localZone),
  }
}
