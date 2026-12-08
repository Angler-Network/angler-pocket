import { serve } from '@hono/node-server'

import { createApp } from './app'
import { loadConfig } from './config'

const config = loadConfig(process.env)
const app = createApp(config)

serve({ fetch: app.fetch, port: config.port }, (info) => {
  console.log(`api listening on :${info.port}${config.demo ? ' (demo mode)' : ''}`)
})
