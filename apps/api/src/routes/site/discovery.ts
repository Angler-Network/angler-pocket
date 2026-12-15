import { Hono } from 'hono'

import type { Config } from '../../core/config'
import { buildIndex } from '../../discovery/index-doc'
import { buildLlmsTxt } from '../../discovery/llms'
import { buildOpenApi } from '../../discovery/openapi'
import { originOf } from '../../discovery/origin'
import { routeTable } from '../../discovery/route-table'

/** The documents that describe the API: the index, the guide for agents and the OpenAPI document. */
export function discoveryRoutes(config: Config) {
  const index = buildIndex(routeTable)
  const openApi = buildOpenApi(routeTable, config.commit)
  // The address in the documents is the one that the client used, unless the deploy sets it.
  const trustProxy = config.rateLimit.proxyHops > 0
  const routes = new Hono()

  routes.get('/', (c) => c.json(index))
  routes.get('/llms.txt', (c) =>
    c.text(buildLlmsTxt(routeTable, originOf(c, config.publicUrl, trustProxy), config.rateLimit), 200, {
      'content-type': 'text/markdown; charset=utf-8',
    }),
  )
  routes.get('/openapi.json', (c) =>
    c.json({ ...openApi, servers: [{ url: originOf(c, config.publicUrl, trustProxy) }] }),
  )

  return routes
}
