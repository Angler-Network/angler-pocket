import type { ErrorHandler } from 'hono'

import { MarketCalendarRangeError } from '../market/state'
import { UpstreamError } from '../upstream'

/** An upstream that fails is a 502 for the app; any other error is a bug and goes on to Hono. */
export const upstreamErrors: ErrorHandler = (error, c) => {
  if (error instanceof UpstreamError) {
    console.warn(error.message, error.cause instanceof Error ? `(${error.cause.name}: ${error.cause.message})` : '')
    return c.json({ error: 'upstream_unavailable' }, 502)
  }
  throw error
}

/** The routes that read the exchange calendar: an expired calendar is a 503, then the upstream rule. */
export const marketErrors: ErrorHandler = (error, c) => {
  if (error instanceof MarketCalendarRangeError) {
    console.error(error.message)
    return c.json({ error: 'market_calendar_expired' }, 503)
  }
  return upstreamErrors(error, c)
}
