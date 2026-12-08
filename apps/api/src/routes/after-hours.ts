import type { AfterHoursFeed } from '@angler-pocket/shared'
import { Hono } from 'hono'

import type { AfterHoursService } from '../after-hours/service'
import { marketErrors } from './errors'

export function afterHoursRoutes(service: AfterHoursService) {
  const routes = new Hono()

  routes.onError(marketErrors)

  routes.get('/after-hours', async (c) => c.json<AfterHoursFeed>(await service.feed()))

  return routes
}
