import { serve } from '@hono/node-server'

import { createApp } from './app'
import { coingeckoCalls, startUsageLog } from './coingecko/usage'
import { loadConfig } from './config'

const config = loadConfig(process.env)
if (config.demo && config.coingecko.apiKey !== undefined) {
  console.warn('demo mode is on although a Coingecko key is set: the API serves recorded data, not live prices')
}
const app = createApp(config)
if (!config.demo) startUsageLog(coingeckoCalls, config.coingecko.usageLogSeconds)

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`api listening on :${info.port}${config.demo ? ' (demo mode)' : ''}`)
})
