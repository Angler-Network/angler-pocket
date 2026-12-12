import { COINGECKO_ATTRIBUTION } from './attribution'
import type { RouteDoc } from './route-table'

export const DOCS_PATH = '/llms.txt'
const OPENAPI_PATH = '/openapi.json'

/** The JSON that `GET /` answers: where the documents are, and every route with one line. */
export function buildIndex(table: readonly RouteDoc[]) {
  return {
    name: 'Angler Pocket API',
    description:
      'Tokenized stocks on Solana: how far each moved since its exchange closed, the news about it, and its liquidity.',
    docs: DOCS_PATH,
    openapi: OPENAPI_PATH,
    attribution: COINGECKO_ATTRIBUTION,
    routes: table.map(({ method, path, summary }) => ({ method, path, summary })),
  }
}
