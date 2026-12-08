import type { Health } from '@angler-pocket/shared'
import { Hono } from 'hono'

import type { Config } from './config'

export function createApp(config: Config) {
  const app = new Hono()

  app.get('/health', (c) => c.json<Health>({ status: 'ok', demo: config.demo }))

  return app
}
