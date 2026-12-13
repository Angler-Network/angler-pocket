import { z } from 'zod'

import { COINGECKO_ATTRIBUTION } from './attribution'
import { openApiPath } from './openapi-path'
import type { RouteDoc } from './route-table'

export const DOCS_PATH = '/llms.txt'
const OPENAPI_PATH = '/openapi.json'

export const indexSchema = z.object({
  name: z.string(),
  description: z.string(),
  docs: z.string(),
  openapi: z.string(),
  attribution: z.string(),
  routes: z.array(z.object({ method: z.string(), path: z.string(), summary: z.string() })),
  /** The routes that only the app uses (the swap, the RPC relay, the app link files): in the OpenAPI document only. */
  appRoutes: z.array(z.string()),
})

/**
 * The JSON that `GET /` answers: where the documents are, every route that a client of the data uses with one line, and
 * the names of the routes that only the app uses.
 */
export function buildIndex(table: readonly RouteDoc[]): z.infer<typeof indexSchema> {
  return {
    name: 'Angler Pocket API',
    description:
      'Tokenized stocks on Solana: how far each moved since its exchange closed, the news about it, and its liquidity.',
    docs: DOCS_PATH,
    openapi: OPENAPI_PATH,
    attribution: COINGECKO_ATTRIBUTION,
    routes: table
      .filter((route) => route.plumbing !== true)
      .map(({ method, path, summary }) => ({ method, path: openApiPath(path), summary })),
    appRoutes: appRoutesOf(table),
  }
}

/** "POST /swap" and the like: the routes that only the app uses. */
export function appRoutesOf(table: readonly RouteDoc[]): string[] {
  return table.filter((route) => route.plumbing === true).map((route) => `${route.method} ${openApiPath(route.path)}`)
}
