import {
  afterHoursFeedSchema,
  alertsSchema,
  boardSchema,
  earningsEventsSchema,
  firstPublicationSchema,
  healthSchema,
  newsFeedSchema,
  nextOpenSchema,
  ohlcvCandleSchema,
  ohlcvTimeframeSchema,
  portfolioSchema,
  SMART_WALLETS_FOLLOW_MAX,
  smartWalletsSchema,
  stockSchema,
  stockSearchSchema,
  stockVenuesResponseSchema,
  stockVersionsSchema,
  swapRequestSchema,
  swapResponseSchema,
  versionComparisonSchema,
  walletActivitySchema,
} from '@angler-pocket/shared'
import { z } from 'zod'

import { boardExample, stockExample } from './examples'
import { indexSchema } from './index-doc'

export type ParamDoc = {
  name: string
  in: 'path' | 'query'
  description: string
  required: boolean
  type: 'string' | 'integer'
  enum?: readonly string[]
  example: string
}

export type RouteDoc = {
  method: 'GET' | 'POST'
  /** The path as Hono registers it: `/stocks/:ticker`. */
  path: string
  /** One line: what the route returns. */
  summary: string
  params?: readonly ParamDoc[]
  /** A route that the app and the wallet use, not a client of the data: the index and the guide for agents leave it out. */
  plumbing?: true
  /** The JSON body of a POST. */
  request?: z.ZodType
  /** The body of a 200 answer: a zod schema for JSON, or a media type with the JSON schema of what is not a plain JSON shape. */
  response: z.ZodType | { mediaType: string; schema: Record<string, unknown> }
  /** A real answer, shown in the OpenAPI document; it must parse with the response schema (a test checks). */
  responseExample?: unknown
  /** The path and query of the curl example in `/llms.txt`; the host comes from the config. */
  example: string
  /** The error codes of the route, with their status. */
  errors?: readonly { status: number; error: string }[]
}

const tickerParam = (example: string): ParamDoc => ({
  name: 'ticker',
  in: 'path',
  description: 'The ticker of a US listed company, with a share class after a dot or a hyphen (BRK.B).',
  required: true,
  type: 'string',
  example,
})
const mintParam: ParamDoc = {
  name: 'mint',
  in: 'path',
  description: 'The Solana mint address of the token.',
  required: true,
  type: 'string',
  example: 'So11111111111111111111111111111111111111112',
}
const limitParam: ParamDoc = {
  name: 'limit',
  in: 'query',
  description: 'The most items to return.',
  required: false,
  type: 'integer',
  example: '20',
}
const walletQuery: ParamDoc = {
  name: 'wallet',
  in: 'query',
  description: 'The Solana address of the wallet.',
  required: true,
  type: 'string',
  example: '11111111111111111111111111111111',
}

const invalidQuery = { status: 400, error: 'invalid_query' } as const
const upstream = { status: 502, error: 'upstream_unavailable' } as const
const jsonRpc = z.object({ jsonrpc: z.literal('2.0'), id: z.union([z.string(), z.number(), z.null()]) })

/**
 * Every route of the API, once. The index at `/`, `/openapi.json` and `/llms.txt` are all built from this table, and a
 * test walks the routes of the app against it, so a new route that is not described here fails the build.
 */
export const routeTable: readonly RouteDoc[] = [
  {
    method: 'GET',
    path: '/',
    summary: 'This index: the routes of the API with a line each, and the links to the documents about them.',
    response: indexSchema,
    example: '/',
  },
  {
    method: 'GET',
    path: '/llms.txt',
    summary: 'A short Markdown guide for people and agents: units, the market-state object, one curl per route.',
    response: { mediaType: 'text/markdown', schema: { type: 'string' } },
    example: '/llms.txt',
  },
  {
    method: 'GET',
    path: '/openapi.json',
    summary: 'The OpenAPI 3.1 document of every route, generated from the schemas of the shared package.',
    response: { mediaType: 'application/json', schema: { type: 'object' } },
    example: '/openapi.json',
  },
  {
    method: 'GET',
    path: '/health',
    summary: 'Whether the API is up, whether it serves recorded data (demo), and the commit it runs. Not rate limited.',
    response: healthSchema,
    example: '/health',
  },
  {
    method: 'GET',
    path: '/after-hours/board',
    summary:
      'Every tokenized stock with a reliable price: price now, price at the last close, move since, liquidity, a sparkline.',
    response: boardSchema,
    responseExample: boardExample,
    example: '/after-hours/board',
    errors: [upstream],
  },
  {
    method: 'GET',
    path: '/after-hours',
    summary: 'News about tokenized stocks that came out while the exchange was closed, with the move on Solana since.',
    response: afterHoursFeedSchema,
    example: '/after-hours',
    errors: [upstream],
  },
  {
    method: 'GET',
    path: '/stocks/search',
    summary: 'Find a tokenized stock by ticker or company name.',
    params: [
      {
        name: 'q',
        in: 'query',
        description: 'A ticker or part of a company name, up to 40 characters.',
        required: true,
        type: 'string',
        example: 'nvidia',
      },
    ],
    response: stockSearchSchema,
    example: '/stocks/search?q=nvidia',
    errors: [{ status: 400, error: 'invalid_query' }],
  },
  {
    method: 'GET',
    path: '/stocks/:ticker',
    summary: 'One stock as on the board, with its stories since the last close and the market state.',
    params: [tickerParam('NVDA')],
    response: stockSchema,
    responseExample: stockExample,
    example: '/stocks/NVDA',
    errors: [{ status: 400, error: 'invalid_ticker' }, { status: 404, error: 'unknown_ticker' }, upstream],
  },
  {
    method: 'GET',
    path: '/stocks/:ticker/venues',
    summary: 'The venues that trade the stock now, from CoinGecko; null in demo mode.',
    params: [tickerParam('NVDA')],
    response: stockVenuesResponseSchema,
    example: '/stocks/NVDA/venues',
    errors: [{ status: 400, error: 'invalid_ticker' }, upstream],
  },
  {
    method: 'GET',
    path: '/stocks/:ticker/versions',
    summary:
      'Every tokenized version of the stock on Solana: issuer, pool price, gap to the all-venue price, 24h volume, and whether the stock guard trusts the price.',
    params: [tickerParam('NVDA')],
    response: stockVersionsSchema,
    example: '/stocks/NVDA/versions',
    errors: [{ status: 400, error: 'invalid_ticker' }, { status: 404, error: 'unknown_ticker' }, upstream],
  },
  {
    method: 'GET',
    path: '/stocks/:ticker/comparison',
    summary:
      'How the two deepest reliable Solana versions of the stock moved over the same window since a headline, in percent and as a difference in percentage points; closed with a reason when a candle is missing or fewer than two versions are reliable.',
    params: [
      tickerParam('NVDA'),
      {
        name: 'since',
        in: 'query',
        description: 'The time of the headline, an ISO 8601 date and time.',
        required: true,
        type: 'string',
        example: '2026-12-13T12:05:00.000Z',
      },
    ],
    response: versionComparisonSchema,
    example: '/stocks/NVDA/comparison?since=2026-12-13T12:05:00.000Z',
    errors: [
      { status: 400, error: 'invalid_ticker' },
      { status: 400, error: 'invalid_since' },
      { status: 404, error: 'unknown_ticker' },
      upstream,
    ],
  },
  {
    method: 'GET',
    path: '/stocks/:ticker/next-open',
    summary:
      'Where the stock is likely to open on Solana against the last close, with a range, while the exchange is closed, and how past estimates did.',
    params: [tickerParam('NVDA')],
    response: nextOpenSchema,
    example: '/stocks/NVDA/next-open',
    errors: [{ status: 400, error: 'invalid_ticker' }, { status: 404, error: 'not_on_board' }, upstream],
  },
  {
    method: 'GET',
    path: '/earnings-events',
    summary: 'Earnings releases (8-K item 2.02) of the tickers that came out while the exchange was closed.',
    params: [
      {
        name: 'tickers',
        in: 'query',
        description: 'Tickers separated by commas.',
        required: true,
        type: 'string',
        example: 'NVDA,AAPL',
      },
    ],
    response: earningsEventsSchema,
    example: '/earnings-events?tickers=NVDA,AAPL',
    errors: [invalidQuery, { status: 503, error: 'busy' }, upstream],
  },
  {
    method: 'GET',
    path: '/smart-wallets',
    summary:
      'Wallets that bought a token before news about it, from the Movers API: for each, the notes where it bought before the news (n), the notes where the price followed in the hour after (k), and the notes. Small samples, one hour window, correlation and not knowledge.',
    response: smartWalletsSchema,
    example: '/smart-wallets',
    errors: [upstream],
  },
  {
    method: 'GET',
    path: '/smart-wallets/activity',
    summary:
      'The buys that the wallets made on chain since a time, each with the first Angler news about the token after the buy. A buy is a token that the wallet got while it gave a stablecoin or SOL. Read through our RPC, so it may lag; a wallet that could not be read in full is in unavailable.',
    params: [
      {
        name: 'wallets',
        in: 'query',
        description: `Solana addresses separated by commas, at most ${SMART_WALLETS_FOLLOW_MAX}.`,
        required: true,
        type: 'string',
        example: '11111111111111111111111111111111',
      },
      {
        name: 'since',
        in: 'query',
        description:
          'An ISO 8601 time. A time older than the lookback of the API (SMART_WALLETS_LOOKBACK_HOURS) is cut to it.',
        required: true,
        type: 'string',
        example: '2026-12-14T00:00:00Z',
      },
    ],
    response: walletActivitySchema,
    example: '/smart-wallets/activity?wallets=11111111111111111111111111111111&since=2026-12-14T00:00:00Z',
    errors: [invalidQuery, { status: 503, error: 'busy' }],
  },
  {
    method: 'GET',
    path: '/portfolio/:wallet',
    summary: 'What the tokens of a Solana wallet are worth: holdings with price, value and 24 hour change.',
    params: [{ ...walletQuery, in: 'path' }],
    response: portfolioSchema,
    example: '/portfolio/11111111111111111111111111111111',
    errors: [{ status: 400, error: 'invalid_wallet' }, upstream],
  },
  {
    method: 'GET',
    path: '/tokens/:mint/ohlcv',
    summary: 'Price candles of a token, from its top pool.',
    params: [
      mintParam,
      {
        name: 'timeframe',
        in: 'query',
        description: 'The span of the chart.',
        required: false,
        type: 'string',
        enum: ohlcvTimeframeSchema.options,
        example: '24h',
      },
    ],
    response: z.array(ohlcvCandleSchema),
    example: '/tokens/So11111111111111111111111111111111111111112/ohlcv?timeframe=24h',
    errors: [{ status: 400, error: 'invalid_mint' }, { status: 404, error: 'no_market' }, upstream],
  },
  {
    method: 'GET',
    path: '/tokens/:mint/news',
    summary: 'Recent news about a token, each with the price move since it came out.',
    params: [mintParam, limitParam],
    response: newsFeedSchema,
    example: '/tokens/So11111111111111111111111111111111111111112/news',
    errors: [{ status: 400, error: 'invalid_mint' }, { status: 404, error: 'unknown_token' }, upstream],
  },
  {
    method: 'GET',
    path: '/news/first-publication',
    summary:
      'The oldest publication that Angler holds of the story of a news link, and the move of the stock token since then. The link is looked up in the last 48 hours of English news, never opened.',
    params: [
      {
        name: 'url',
        in: 'query',
        description:
          'The link of a news page, as a user shares it. Tracking parameters, a fragment, www and a trailing slash do not matter.',
        required: true,
        type: 'string',
        example: 'https://www.cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html',
      },
    ],
    response: firstPublicationSchema,
    example:
      '/news/first-publication?url=https%3A%2F%2Fwww.cnbc.com%2F2026%2F12%2F14%2Findia-indigo-flights-cancelled-microsoft-outage.html',
    errors: [invalidQuery, upstream],
  },
  {
    method: 'GET',
    path: '/news',
    summary: 'News about the tokens that a wallet holds.',
    params: [
      {
        name: 'mints',
        in: 'query',
        description: 'Mint addresses separated by commas.',
        required: true,
        type: 'string',
        example: 'So11111111111111111111111111111111111111112',
      },
      limitParam,
    ],
    response: newsFeedSchema,
    example: '/news?mints=So11111111111111111111111111111111111111112',
    errors: [invalidQuery, upstream],
  },
  {
    method: 'GET',
    path: '/alerts',
    summary: 'News about the tokens of a wallet since a time, with the price move: what a notification shows.',
    params: [
      walletQuery,
      {
        name: 'since',
        in: 'query',
        description: 'An ISO 8601 UTC time.',
        required: true,
        type: 'string',
        example: '2026-12-01T00:00:00Z',
      },
    ],
    response: alertsSchema,
    example: '/alerts?wallet=11111111111111111111111111111111&since=2026-12-01T00:00:00Z',
    errors: [{ status: 400, error: 'invalid_wallet' }, invalidQuery, upstream],
  },
  {
    method: 'POST',
    path: '/swap',
    summary: 'The quote and the unsigned transaction to buy or sell a tokenized stock. The wallet signs it.',
    request: swapRequestSchema,
    response: swapResponseSchema,
    example: '/swap',
    plumbing: true,
    errors: [
      { status: 400, error: 'invalid_swap' },
      { status: 422, error: 'no_route' },
      { status: 429, error: 'busy' },
      upstream,
    ],
  },
  {
    method: 'POST',
    path: '/rpc',
    summary: 'A Solana JSON-RPC proxy for the read calls that the app needs. The key stays on the server.',
    request: jsonRpc.extend({ method: z.string(), params: z.array(z.unknown()).optional() }),
    response: jsonRpc.extend({ result: z.unknown().optional() }),
    example: '/rpc',
    plumbing: true,
  },
  {
    method: 'GET',
    path: '/.well-known/assetlinks.json',
    summary: 'The Digital Asset Links file that lets a wallet verify the Android app against this origin.',
    response: { mediaType: 'application/json', schema: { type: 'array', items: { type: 'object' } } },
    example: '/.well-known/assetlinks.json',
    plumbing: true,
  },
  {
    method: 'GET',
    path: '/app-icon.png',
    summary: 'The icon of the app, shown by the wallet when it asks to connect.',
    response: { mediaType: 'image/png', schema: { type: 'string', format: 'binary' } },
    example: '/app-icon.png',
    plumbing: true,
  },
]
