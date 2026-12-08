import type { AfterHoursFeed } from '@angler-pocket/shared'
import { Hono } from 'hono'

import type { AfterHoursService } from '../after-hours/service'
import { MarketCalendarRangeError } from '../market/state'
import { UpstreamError } from '../upstream'

export function afterHoursRoutes(service: AfterHoursService) {
  const routes = new Hono()

  routes.onError((error, c) => {
    if (error instanceof UpstreamError) {
      console.warn(error.message, error.cause instanceof Error ? `(${error.cause.name}: ${error.cause.message})` : '')
      return c.json({ error: 'upstream_unavailable' }, 502)
    }
    if (error instanceof MarketCalendarRangeError) {
      console.error(error.message)
      return c.json({ error: 'market_calendar_expired' }, 503)
    }
    throw error
  })

  routes.get('/after-hours', async (c) => c.json<AfterHoursFeed>(await service.feed()))

  return routes
}
