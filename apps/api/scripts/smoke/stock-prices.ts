import type { AfterHoursFeed } from '@angler-pocket/shared'
import { z } from 'zod'

import { MAX_ADDRESSES_PER_REQUEST } from '../../src/coingecko/client'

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

// A coin price by contract address; a coin that Coingecko cannot price has no entry or a null price.
const coinPricesSchema = z.record(z.string(), z.object({ usd: z.number().nullable().optional() }))

type Scaled = { mint: string; symbol: string; priceUsd: number; multiplier: number }

/**
 * The tokenized stocks of the feed whose price was divided by a multiplier other than 1, once each, the largest
 * multiplier first (the biggest possible error), at most `max`. Picked from the response, never from a list.
 */
function scaledStocks(feed: AfterHoursFeed, max: number): Scaled[] {
  const byMint = new Map<string, Scaled>()
  for (const { token } of feed.items) {
    if (token.multiplier !== 1 && token.priceUsd !== null) {
      byMint.set(token.mint, {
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

async function coinPrices(
  baseUrl: string,
  apiKey: string | undefined,
  mints: readonly string[],
): Promise<Map<string, number> | null> {
  const url = new URL(`${baseUrl.replace(/\/$/, '')}/simple/token_price/solana`)
  url.searchParams.set('contract_addresses', mints.join(','))
  url.searchParams.set('vs_currencies', 'usd')
  const headers = new Headers({ accept: 'application/json' })
  if (apiKey !== undefined) {
    headers.set(url.hostname.startsWith(PRO_HOST_PREFIX) ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key', apiKey)
  }
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  // A rate limit or an outage of the reference says nothing about our prices; any other refusal is ours to fix.
  if (response.status === HTTP_TOO_MANY_REQUESTS || response.status >= HTTP_SERVER_ERROR) return null
  if (!response.ok) throw new Error(`Coingecko answered ${response.status}`)
  const parsed = coinPricesSchema.safeParse(await response.json())
  if (!parsed.success) throw new Error('the Coingecko answer breaks its contract')
  const prices = new Map<string, number>()
  for (const [mint, { usd }] of Object.entries(parsed.data)) {
    if (typeof usd === 'number' && usd > 0) prices.set(mint, usd)
  }
  return prices
}

/**
 * The price of a tokenized stock with a multiplier must be near the price of its coin on Coingecko, which is per share
 * (the onchain price is per raw unit, so a price that forgot the multiplier is off by that multiplier). Throws a line
 * that names each token that is off, with both prices and the multiplier. A coin that Coingecko cannot price is left
 * out, and so is the rest when Coingecko is rate limited or down. The check covers a split or a large step; a dividend step is smaller than the tolerance.
 */
export async function checkStockPrices(feed: AfterHoursFeed, env: NodeJS.ProcessEnv = process.env): Promise<string> {
  const config = envSchema.parse(env)
  const stocks = scaledStocks(feed, config.LIVE_SMOKE_MAX_STOCKS)
  if (stocks.length === 0) return 'no stock with a multiplier in the feed'

  // The keyless plan allows one address in a request.
  const batchSize = config.COINGECKO_API_KEY === undefined ? 1 : MAX_ADDRESSES_PER_REQUEST
  const reference = new Map<string, number>()
  let unavailable = false
  for (let i = 0; i < stocks.length && !unavailable; i += batchSize) {
    const batch = stocks.slice(i, i + batchSize).map(({ mint }) => mint)
    const prices = await coinPrices(config.COINGECKO_BASE_URL, config.COINGECKO_API_KEY, batch)
    if (prices === null) unavailable = true
    else for (const [mint, price] of prices) reference.set(mint, price)
  }

  const misses: string[] = []
  let compared = 0
  for (const { mint, symbol, priceUsd, multiplier } of stocks) {
    const coinUsd = reference.get(mint)
    if (coinUsd === undefined) continue
    compared += 1
    const offPct = (Math.abs(priceUsd - coinUsd) / coinUsd) * PERCENT
    if (offPct > config.LIVE_SMOKE_PRICE_TOLERANCE_PCT) {
      misses.push(
        `${symbol} ${mint}: shown $${priceUsd.toFixed(2)}, Coingecko coin $${coinUsd.toFixed(2)}, multiplier ${multiplier}, ` +
          `off by ${offPct.toFixed(1)}% (tolerance ${config.LIVE_SMOKE_PRICE_TOLERANCE_PCT}%)`,
      )
    }
  }
  if (misses.length > 0) throw new Error(misses.join('; '))
  const checked = `${compared} of ${stocks.length} stocks with a multiplier are within ${config.LIVE_SMOKE_PRICE_TOLERANCE_PCT}% of Coingecko`
  return unavailable ? `${checked} (Coingecko was rate limited or down, the rest were not checked)` : checked
}
