import type { AfterHoursFeed } from '@angler-pocket/shared'
import { z } from 'zod'

import { tickerKey } from '../../src/ticker-map/rules'

const PERCENT = 100
const PRO_HOST_PREFIX = 'pro-api.'
const REQUEST_TIMEOUT_MS = 30_000
const HTTP_TOO_MANY_REQUESTS = 429
const HTTP_SERVER_ERROR = 500

const envSchema = z.object({
  COINGECKO_BASE_URL: z.httpUrl().default('https://api.coingecko.com/api/v3'),
  // A secret that is not set reaches the step as an empty string.
  COINGECKO_API_KEY: z.preprocess((value) => (value === '' ? undefined : value), z.string().trim().min(1).optional()),
  LIVE_SMOKE_PRICE_TOLERANCE_PCT: z.coerce.number().positive().default(5),
  LIVE_SMOKE_MAX_STOCKS: z.coerce.number().int().positive().default(5),
})

// `/rwas/list`: a symbol is not unique (a commodity can share it with a stock), so a ticker maps to an id only when exactly
// one stock or ETF has the symbol, as in the guard of the API.
const rwaListSchema = z.array(z.object({ id: z.string(), symbol: z.string(), asset_type: z.string() }))
// `/rwas/markets` by id: the aggregated price over all tokenized venues.
const rwaMarketsSchema = z.array(
  z.object({ id: z.string(), tokenized_market_data: z.object({ current_price: z.number().nullish() }).nullish() }),
)
const STOCK_ASSET_TYPES = new Set(['stock', 'etf'])

type Scaled = { ticker: string; mint: string; symbol: string; priceUsd: number; multiplier: number }

/**
 * The tokenized stocks of the feed whose price was divided by a multiplier other than 1, once each, the largest
 * multiplier first (the biggest possible error), at most `max`. Picked from the response, never from a list.
 */
function scaledStocks(feed: AfterHoursFeed, max: number): Scaled[] {
  const byMint = new Map<string, Scaled>()
  for (const { ticker, token } of feed.items) {
    if (token.multiplier !== 1 && token.priceUsd !== null) {
      byMint.set(token.mint, {
        ticker,
        mint: token.mint,
        symbol: token.symbol,
        priceUsd: token.priceUsd,
        multiplier: token.multiplier,
      })
    }
  }
  const size = (stock: Scaled) => Math.abs(Math.log(stock.multiplier))
  return [...byMint.values()].sort((a, b) => size(b) - size(a)).slice(0, max)
}

/** One GET of the RWA endpoints, parsed; null when Coingecko is rate limited or down. */
async function rwaGet<T>(
  baseUrl: string,
  apiKey: string | undefined,
  path: string,
  schema: z.ZodType<T>,
  params: Record<string, string> = {},
): Promise<T | null> {
  const url = new URL(`${baseUrl.replace(/\/$/, '')}${path}`)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  const headers = new Headers({ accept: 'application/json' })
  if (apiKey !== undefined) {
    headers.set(url.hostname.startsWith(PRO_HOST_PREFIX) ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key', apiKey)
  }
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  // A rate limit or an outage of the reference says nothing about our prices; any other refusal is ours to fix.
  if (response.status === HTTP_TOO_MANY_REQUESTS || response.status >= HTTP_SERVER_ERROR) return null
  if (!response.ok) throw new Error(`Coingecko answered ${response.status}`)
  const parsed = schema.safeParse(await response.json())
  if (!parsed.success) throw new Error('the Coingecko answer breaks its contract')
  return parsed.data
}

/** The all-venue price by `tickerKey`; a ticker that two stocks share has none. Null when Coingecko is down. */
async function allVenuePrices(
  baseUrl: string,
  apiKey: string | undefined,
  tickers: readonly string[],
): Promise<Map<string, number> | null> {
  const list = await rwaGet(baseUrl, apiKey, '/rwas/list', rwaListSchema)
  if (list === null) return null
  const wanted = new Set(tickers.map(tickerKey))
  const idsBySymbol = new Map<string, string[]>()
  for (const { id, symbol, asset_type } of list) {
    const key = tickerKey(symbol)
    if (wanted.has(key) && STOCK_ASSET_TYPES.has(asset_type))
      idsBySymbol.set(key, [...(idsBySymbol.get(key) ?? []), id])
  }
  const ids = new Map(
    [...idsBySymbol].flatMap(([symbol, found]) =>
      found.length === 1 && found[0] ? [[symbol, found[0]] as const] : [],
    ),
  )
  if (ids.size === 0) return new Map()
  const markets = await rwaGet(baseUrl, apiKey, '/rwas/markets', rwaMarketsSchema, { ids: [...ids.values()].join(',') })
  if (markets === null) return null
  const priceOfId = new Map(
    markets.flatMap((row) =>
      row.tokenized_market_data?.current_price ? [[row.id, row.tokenized_market_data.current_price] as const] : [],
    ),
  )
  return new Map(
    [...ids].flatMap(([symbol, id]) => (priceOfId.has(id) ? [[symbol, priceOfId.get(id) ?? 0] as const] : [])),
  )
}

/**
 * The price of a tokenized stock with a multiplier must be near the all-venue price of its stock on Coingecko (RWA
 * data), which is per share (the onchain price is per raw unit, so a price that forgot the multiplier is off by that
 * multiplier). Throws a line that names each token that is off, with both prices and the multiplier. A stock that
 * Coingecko has no price for is left out, and so is the rest when Coingecko is rate limited or down. The check covers a
 * split or a large step; a dividend step is smaller than the tolerance.
 */
export async function checkStockPrices(feed: AfterHoursFeed, env: NodeJS.ProcessEnv = process.env): Promise<string> {
  const config = envSchema.parse(env)
  const stocks = scaledStocks(feed, config.LIVE_SMOKE_MAX_STOCKS)
  if (stocks.length === 0) return 'no stock with a multiplier in the feed'

  const reference = await allVenuePrices(
    config.COINGECKO_BASE_URL,
    config.COINGECKO_API_KEY,
    stocks.map(({ ticker }) => ticker),
  )
  const misses: string[] = []
  let compared = 0
  for (const { ticker, mint, symbol, priceUsd, multiplier } of stocks) {
    const allVenuesUsd = reference?.get(tickerKey(ticker))
    if (allVenuesUsd === undefined) continue
    compared += 1
    const offPct = (Math.abs(priceUsd - allVenuesUsd) / allVenuesUsd) * PERCENT
    if (offPct > config.LIVE_SMOKE_PRICE_TOLERANCE_PCT) {
      misses.push(
        `${symbol} ${mint}: shown $${priceUsd.toFixed(2)}, Coingecko all venues $${allVenuesUsd.toFixed(2)}, multiplier ${multiplier}, ` +
          `off by ${offPct.toFixed(1)}% (tolerance ${config.LIVE_SMOKE_PRICE_TOLERANCE_PCT}%)`,
      )
    }
  }
  if (misses.length > 0) throw new Error(misses.join('; '))
  const checked = `${compared} of ${stocks.length} stocks with a multiplier are within ${config.LIVE_SMOKE_PRICE_TOLERANCE_PCT}% of the Coingecko all-venue price`
  return reference === null ? `${checked} (Coingecko was rate limited or down, the rest were not checked)` : checked
}
