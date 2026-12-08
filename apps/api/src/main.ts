import { serve } from '@hono/node-server'

import { createApp } from './app'
import { loadConfig } from './config'

const config = loadConfig(process.env)
if (config.demo && config.coingecko.apiKey !== undefined) {
  console.warn('demo mode is on although a Coingecko key is set: the API serves recorded data, not live prices')
}
const app = createApp(config)

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`api listening on :${info.port}${config.demo ? ' (demo mode)' : ''}`)
})
