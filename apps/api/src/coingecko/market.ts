import type { OhlcvCandle, OhlcvTimeframe } from '@angler-pocket/shared'

import { TtlCache } from '../cache'
import { UpstreamError } from '../upstream'
import type { Config } from '../config'
import type { SnapshotMap, TokenSnapshot } from '../portfolio/types'
import { createCoingeckoClient, MAX_ADDRESSES_PER_REQUEST, NETWORK, type CoingeckoClient } from './client'
import { OHLCV_QUERIES } from './timeframes'

const MS_PER_SECOND = 1000
const MAX_PARALLEL_BATCHES = 4

function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size))
  return chunks
}

function poolAddress(id: string): string {
  const prefix = `${NETWORK}_`
  return id.startsWith(prefix) ? id.slice(prefix.length) : id
}

async function fetchSnapshots(
  client: CoingeckoClient,
  mints: readonly string[],
): Promise<Map<string, TokenSnapshot | null>> {
  const [prices, infos] = await Promise.all([client.tokenPrices(mints), client.tokenInfos(mints)])
  const infoByMint = new Map(infos.map((info) => [info.attributes.address, info]))
  const result = new Map<string, TokenSnapshot | null>()
  for (const mint of mints) {
    const info = infoByMint.get(mint)
    const priceUsd = prices.token_prices[mint] ?? null
    if (info === undefined && priceUsd === null) {
      result.set(mint, null)
      continue
    }
    const topPool = info?.relationships?.top_pools.data[0]
    result.set(mint, {
      mint,
      symbol: info?.attributes.symbol ?? null,
      name: info?.attributes.name ?? null,
      logoUrl: info?.attributes.image_url ?? null,
      priceUsd,
      change24hPct: prices.h24_price_change_percentage?.[mint] ?? null,
      reserveUsd: prices.total_reserve_in_usd?.[mint] ?? null,
      topPoolAddress: topPool === undefined ? null : poolAddress(topPool.id),
    })
  }
  return result
}

export type Market = ReturnType<typeof createMarket>

export function createMarket(
  config: Config,
  client: CoingeckoClient = createCoingeckoClient(config, fetch),
  now = Date.now,
) {
  const ttlMs = config.cacheTtlSeconds * MS_PER_SECOND
  const snapshotCache = new TtlCache<TokenSnapshot | null>(ttlMs, now)
  const candleCache = new TtlCache<OhlcvCandle[]>(ttlMs, now)

  async function snapshots(mints: readonly string[]): Promise<SnapshotMap> {
    const result = new Map<string, TokenSnapshot | null>()
    const missing: string[] = []
    for (const mint of new Set(mints)) {
      const cached = snapshotCache.get(mint)
      if (cached === undefined) missing.push(mint)
      else result.set(mint, cached)
    }
    // Waves of parallel batches; the first failed wave stops the rest so a rejected key or a rate limit is not hammered.
    const batches = chunk(missing, MAX_ADDRESSES_PER_REQUEST)
    for (const wave of chunk(batches, MAX_PARALLEL_BATCHES)) {
      const settled = await Promise.allSettled(wave.map((batch) => fetchSnapshots(client, batch)))
      let failed = false
      for (const outcome of settled) {
        if (outcome.status === 'rejected') {
          failed = true
          console.warn(
            `pricing batch failed: ${outcome.reason instanceof Error ? outcome.reason.message : 'unknown error'}`,
          )
          continue
        }
        for (const [mint, snapshot] of outcome.value) {
          snapshotCache.set(mint, snapshot)
          result.set(mint, snapshot)
        }
      }
      if (failed) break
    }
    return result
  }

  async function topPool(mint: string): Promise<string | null> {
    const found = (await snapshots([mint])).get(mint)
    if (found === undefined) throw new UpstreamError('coingecko', 'pool lookup failed')
    return found?.topPoolAddress ?? null
  }

  return {
    snapshots,
    topPool,

    async candles(mint: string, timeframe: OhlcvTimeframe): Promise<OhlcvCandle[] | null> {
      const key = `${mint}:${timeframe}`
      const cached = candleCache.get(key)
      if (cached !== undefined) return cached
      const pool = await topPool(mint)
      if (pool === null) return null
      const candles = await client.poolOhlcv({ pool, mint, ...OHLCV_QUERIES[timeframe] })
      candleCache.set(key, candles)
      return candles
    },
  }
}
