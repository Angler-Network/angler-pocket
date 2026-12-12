import type { Config } from '../config'
import { COINGECKO_ATTRIBUTION } from './attribution'
import type { RouteDoc } from './route-table'

const MS_PER_SECOND = 1000

function curlOf(route: RouteDoc, baseUrl: string): string {
  const body = route.exampleBody === undefined ? '' : ` -H 'content-type: application/json' -d '${route.exampleBody}'`
  return `curl -s${route.method === 'POST' ? ' -X POST' : ''}${body} '${baseUrl}${route.example}'`
}

function limitsOf({ maxRequests, rpcMaxRequests, swapMaxRequests, windowMs }: Config['rateLimit']): string {
  return `${maxRequests} requests per ${windowMs / MS_PER_SECOND} seconds per client, ${rpcMaxRequests} on /rpc and ${swapMaxRequests} on /swap; /health is not limited. A client over the limit gets 429 with a Retry-After header.`
}

/** The guide for an agent that has only the host name: what the API is, the units, and one curl per route. */
export function buildLlmsTxt(table: readonly RouteDoc[], config: Pick<Config, 'publicUrl' | 'rateLimit'>): string {
  const lines = [
    '# Angler Pocket API',
    '',
    '> Tokenized stocks on Solana. When news about a listed company breaks while its exchange is closed, the token still trades: this API says how far it moved since the close, and shows the news and the liquidity.',
    '',
    '## Units',
    '',
    '- Prices are in USD per share-equivalent (`priceUsd`); `priceAtLastCloseUsd` is the token price on Solana at the last close, not the exchange price.',
    '- Moves (`moveSinceLastClosePct`, `moveSincePublishPct`) are in percent: 3.2 means +3.2%.',
    '- Times are ISO 8601 UTC. `asOf` is the instant that prices and moves are for.',
    '- The market-state object: `exchange` (XNYS), `isOpen`, `lastCloseAt`, `lastOpenAt`, `nextOpenAt`, `nextCloseAt`.',
    '- Every error is JSON with an `error` code. An unknown route answers `{ "error": "not_found", "message": "...", "docs": "/llms.txt" }`.',
    '',
    '## Routes',
    '',
    ...table
      .filter((route) => route.plumbing !== true)
      .map((route) => `- \`${route.method} ${route.path}\`: ${route.summary} \`${curlOf(route, config.publicUrl)}\``),
    '',
    '## Attribution',
    '',
    `Show "${COINGECKO_ATTRIBUTION}" wherever you show prices, moves or liquidity from this API (https://brand.coingecko.com/resources/attribution-guide).`,
    '',
    '## Limits',
    '',
    limitsOf(config.rateLimit),
    '',
  ]
  return lines.join('\n')
}
