import type { ErrorHandler, NotFoundHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'

import { DOCS_PATH } from '../discovery/index-doc'

import { MarketCalendarRangeError } from '../market/state'
import { UpstreamError } from '../core/upstream'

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

/** A route that does not exist: JSON, with the way to the documents, like every other answer of the API. */
export const routeNotFound: NotFoundHandler = (c) =>
  c.json(
    { error: 'not_found', message: `No route ${c.req.method} ${new URL(c.req.url).pathname}. See /`, docs: DOCS_PATH },
    404,
  )

/** What no route handled: a bug. The cause stays in the log; the client gets JSON, not a text page. */
export const unhandledError: ErrorHandler = (error, c) => {
  if (error instanceof HTTPException) return error.getResponse()
  console.error(error)
  return c.json({ error: 'internal_error', message: 'The API failed. Try again later.', docs: DOCS_PATH }, 500)
}
