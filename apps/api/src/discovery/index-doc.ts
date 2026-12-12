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
})

/** The JSON that `GET /` answers: where the documents are, and every route that a client of the data uses, with one line. */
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
  }
}
