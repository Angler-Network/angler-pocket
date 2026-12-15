import { loadSessions, MIN_COVERAGE_DAYS, type Exchange, type SessionsFile } from './sessions'
import { MS_PER_DAY } from '../core/time'

export type MarketState = {
  open: boolean
  /** The close of the latest session that ended at or before `at`. */
  lastClose: Date
  /** The open of the latest session that started at or before `at`: the current one while the exchange is open. */
  lastOpen: Date
  /** The open of the first session that starts after `at`. */
  nextOpen: Date
  /** The close of the current session while the exchange is open, else of the next one. */
  nextClose: Date
}

/** `at` is outside the generated sessions, so the state would be a guess. Regenerate the sessions file. */
export class MarketCalendarRangeError extends RangeError {
  constructor(
    exchange: Exchange,
    at: Date,
    /** `before` the first session of the file (an old time, no harm to the feed) or `after` the last (the file is out of date). */
    readonly side: 'before' | 'after',
  ) {
    super(`no ${exchange} sessions around ${at.toISOString()}; regenerate data/market-sessions.json`)
    this.name = 'MarketCalendarRangeError'
  }
}

export function createMarketState(file: SessionsFile) {
  return function marketState(exchange: Exchange, at: Date): MarketState {
    const sessions = file.exchanges[exchange]
    const time = at.getTime()
    const next = sessions.findIndex((session) => session.open > time)
    const upcoming = sessions[next]
    const previous = sessions[next - 1]
    if (upcoming === undefined) throw new MarketCalendarRangeError(exchange, at, 'after')
    if (previous === undefined) throw new MarketCalendarRangeError(exchange, at, 'before')

    const open = time < previous.close
    // Inside the first session, the close before it is not in the file.
    const lastClose = open ? sessions[next - 2]?.close : previous.close
    if (lastClose === undefined) throw new MarketCalendarRangeError(exchange, at, 'before')
    return {
      open,
      lastClose: new Date(lastClose),
      lastOpen: new Date(previous.open),
      nextOpen: new Date(upcoming.open),
      nextClose: new Date(open ? previous.close : upcoming.close),
    }
  }
}

/**
 * Reads and validates the sessions file; call it at boot so a bad or expiring file fails the start, not a request.
 * A file that ends within `MIN_COVERAGE_DAYS` fails the same way as the test for it.
 */
export function loadMarketState(now: () => number = Date.now) {
  const file = loadSessions()
  for (const [exchange, sessions] of Object.entries(file.exchanges)) {
    const lastClose = sessions.at(-1)?.close ?? 0
    if (lastClose - now() < MIN_COVERAGE_DAYS * MS_PER_DAY) {
      throw new Error(
        `${exchange} sessions end ${new Date(lastClose).toISOString()}, within ${MIN_COVERAGE_DAYS} days: regenerate data/market-sessions.json`,
      )
    }
  }
  return createMarketState(file)
}
