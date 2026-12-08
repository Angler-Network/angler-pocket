import { serve } from '@hono/node-server'

import { createApp } from './app'
import { loadConfig } from './config'
import { loadMarketState } from './market/state'

const config = loadConfig(process.env)
if (config.demo && config.coingecko.apiKey !== undefined) {
  console.warn('demo mode is on although a Coingecko key is set: the API serves recorded data, not live prices')
}
// Fails the start on a missing or invalid sessions file. The After Hours feed will use the result.
loadMarketState()
const app = createApp(config)

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`api listening on :${info.port}${config.demo ? ' (demo mode)' : ''}`)
})
