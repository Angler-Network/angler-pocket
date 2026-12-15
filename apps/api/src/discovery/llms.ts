import type { Config } from '../core/config'
import { COINGECKO_ATTRIBUTION } from './attribution'
import { appRoutesOf } from './index-doc'
import { openApiPath } from './openapi-path'
import type { RouteDoc } from './route-doc'
import { MS_PER_SECOND } from '../core/time'

function limitsOf({ maxRequests, windowMs }: Config['rateLimit']): string {
  return `${maxRequests} requests per ${windowMs / MS_PER_SECOND} seconds per client; /health is not limited. A client over the limit gets 429 with a Retry-After header.`
}

/** The guide for an agent that has only the host name: what the API is, the units, and one curl per route. */
export function buildLlmsTxt(table: readonly RouteDoc[], origin: string, rateLimit: Config['rateLimit']): string {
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
    '- `deepPool` on a board entry: its top pool holds at least `deepPoolUsd` (USD, on the board) and its price is next to the all-venue price. The board lists these first, each group by the size of the move.',
    '- The market-state object: `exchange` (XNYS), `isOpen`, `lastCloseAt`, `lastOpenAt`, `nextOpenAt`, `nextCloseAt`.',
    '- Every error is JSON with an `error` code. An unknown route answers `{ "error": "not_found", "message": "...", "docs": "/llms.txt" }`.',
    '',
    '## Routes',
    '',
    ...table
      .filter((route) => route.plumbing !== true)
      .map(
        (route) =>
          `- \`${route.method} ${openApiPath(route.path)}\`: ${route.summary} \`curl -s '${origin}${route.example}'\``,
      ),
    '',
    `The app also uses ${appRoutesOf(table)
      .map((route) => `\`${route}\``)
      .join(', ')}. They are in \`/openapi.json\` and are not for other clients.`,
    '',
    '## Attribution',
    '',
    `Show "${COINGECKO_ATTRIBUTION}" wherever you show prices, moves or liquidity from this API (https://brand.coingecko.com/resources/attribution-guide).`,
    '',
    '## Limits',
    '',
    limitsOf(rateLimit),
    '',
  ]
  return lines.join('\n')
}
