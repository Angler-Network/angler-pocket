import { serve } from '@hono/node-server'

import { createApp } from './app'
import { coingeckoCalls, startUsageLog } from './coingecko/usage'
import { loadConfig } from './core/config'
import { warmUp } from './warm-up'

const config = loadConfig(process.env)
if (config.demo && config.coingecko.apiKey !== undefined) {
  console.warn('demo mode is on although a Coingecko key is set: the API serves recorded data, not live prices')
}
const app = createApp(config)
if (!config.demo) startUsageLog(coingeckoCalls, config.coingecko.usageLogSeconds)

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`api listening on :${info.port}${config.demo ? ' (demo mode)' : ''}`)
  // Live mode builds the board and the feed now, so the first client after a deploy does not wait for them.
  if (!config.demo) void warmUp(app)
})
