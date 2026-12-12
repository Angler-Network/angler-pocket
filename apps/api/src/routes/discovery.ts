import { Hono } from 'hono'

import type { Config } from '../config'
import { buildIndex } from '../discovery/index-doc'
import { buildLlmsTxt } from '../discovery/llms'
import { buildOpenApi } from '../discovery/openapi'
import { routeTable } from '../discovery/route-table'

/** The documents that describe the API: the index, the guide for agents and the OpenAPI document. */
export function discoveryRoutes(config: Config) {
  const index = buildIndex(routeTable)
  const guide = buildLlmsTxt(routeTable, config)
  const openApi = buildOpenApi(routeTable, config.commit)
  const routes = new Hono()

  routes.get('/', (c) => c.json(index))
  routes.get('/llms.txt', (c) => c.text(guide, 200, { 'content-type': 'text/markdown; charset=utf-8' }))
  routes.get('/openapi.json', (c) => c.json(openApi))

  return routes
}
