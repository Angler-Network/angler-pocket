import type { OhlcvCandle, OhlcvTimeframe } from '@angler-pocket/shared'

import { chunk } from '../../core/chunk'
import { TtlCache } from '../../core/cache'
import { UpstreamError } from '../../core/upstream'
import type { Config } from '../../core/config'
import type { SnapshotMap, TokenSnapshot } from '../../core/token-types'
import type { MintMultipliers } from '../../solana/mint-multipliers'
import { MAX_ADDRESSES_PER_REQUEST, NETWORK, type CoingeckoClient } from '../client'
import type { NativeCoin } from './native-coin'
import { createMinuteCloses } from './minute-closes'
import { adjustCandles, adjustChange24h, adjustPrice, multiplierOf } from './scaled-prices'
import { candleSeconds, OHLCV_QUERIES } from '../timeframes'
import { MS_PER_SECOND } from '../../core/time'

const MAX_PARALLEL_BATCHES = 4
// The candle of one quarter hour that starts at a given instant. Candles of this size start on :00, :15, :30 and :45, so
// one that starts at an opening bell (always at :30) opens at the price of the bell.
const QUARTER_HOUR = { unit: 'minute', aggregate: 15 } as const
const QUARTER_HOUR_SECONDS = 900
// Its open cannot change once the quarter hour has begun; a long time keeps it for the whole session.
const QUARTER_HOUR_TTL_MS = 12 * 60 * 60 * MS_PER_SECOND

function poolAddress(id: string): string {
  const prefix = `${NETWORK}_`
  return id.startsWith(prefix) ? id.slice(prefix.length) : id
}

/**
 * The price of a snapshot is per UI token: the onchain price per raw unit divided by the multiplier in force now. A mint
 * whose multiplier is unknown is left out, as a mint whose pricing failed: no price that may be off by a split is served.
 */
async function fetchSnapshots(
  client: CoingeckoClient,
  multipliers: MintMultipliers,
  mints: readonly string[],
  nowMs: number,
  nativeCoin: NativeCoin | null,
): Promise<Map<string, TokenSnapshot | null>> {
  const [prices, { pools, tokens }, scaledByMint] = await Promise.all([
    client.tokenPrices(mints),
    client.tokenInfos(mints),
    multipliers.read(mints),
  ])
  const infoByMint = new Map(tokens.map((info) => [info.attributes.address, info]))
  const reserveOfPool = new Map(pools.map((pool) => [pool.id, pool.attributes?.reserve_in_usd ?? null]))
  const result = new Map<string, TokenSnapshot | null>()
  for (const mint of mints) {
    const info = infoByMint.get(mint)
    const priceUsd = prices.token_prices[mint] ?? null
    if (info === undefined && priceUsd === null) {
      result.set(mint, null)
      continue
    }
    const scaled = scaledByMint.get(mint)
    if (scaled === undefined) continue
    const topPool = info?.relationships?.top_pools.data[0]
    const change24hPct = prices.h24_price_change_percentage?.[mint] ?? null
    result.set(mint, {
      mint,
      symbol: info?.attributes.symbol ?? null,
      name: info?.attributes.name ?? null,
      logoUrl: info?.attributes.image_url ?? null,
      priceUsd: priceUsd === null ? null : adjustPrice(priceUsd, scaled, nowMs),
      rawPriceUsd: priceUsd,
      multiplier: multiplierOf(scaled, nowMs),
      multiplierSource: scaled === null ? 'none' : 'token-2022 scaledUiAmountConfig',
      change24hPct: change24hPct === null ? null : adjustChange24h(change24hPct, scaled, nowMs),
      reserveUsd: prices.total_reserve_in_usd?.[mint] ?? null,
      topPoolAddress: topPool === undefined ? null : poolAddress(topPool.id),
      topPoolReserveUsd: topPool === undefined ? null : (reserveOfPool.get(topPool.id) ?? null),
      volume24hUsd: info?.attributes.volume_usd?.h24 ?? null,
    })
  }
  const native = nativeCoin === null ? undefined : result.get(nativeCoin.mint)
  if (nativeCoin !== null && native) result.set(nativeCoin.mint, await nativeCoin.snapshot(native))
  return result
}

export type Market = ReturnType<typeof createMarket>

export function createMarket(
  config: Config,
  client: CoingeckoClient,
  multipliers: MintMultipliers,
  now = Date.now,
  nativeCoin: NativeCoin | null = null,
) {
  const ttlMs = config.cacheTtlSeconds * MS_PER_SECOND
  const snapshotCache = new TtlCache<TokenSnapshot | null>(ttlMs, now)
  const candleCache = new TtlCache<OhlcvCandle[]>(ttlMs, now)
  const quarterHourCache = new TtlCache<OhlcvCandle[]>(QUARTER_HOUR_TTL_MS, now)

  // One entry per mint being fetched, so concurrent requests share the upstream call.
  const pending = new Map<string, Promise<TokenSnapshot | null | undefined>>()

  function startBatch(batch: readonly string[]): Promise<Map<string, TokenSnapshot | null> | undefined> {
    const loading = fetchSnapshots(client, multipliers, batch, now(), nativeCoin).then(
      (fetched) => {
        for (const [mint, snapshot] of fetched) snapshotCache.set(mint, snapshot)
        return fetched
      },
      (error: unknown) => {
        console.warn(`pricing batch failed: ${error instanceof Error ? error.message : 'unknown error'}`)
        return undefined
      },
    )
    for (const mint of batch) {
      const entry = loading.then((fetched) => fetched?.get(mint))
      pending.set(mint, entry)
      void entry.finally(() => {
        if (pending.get(mint) === entry) pending.delete(mint)
      })
    }
    return loading
  }

  async function snapshots(mints: readonly string[]): Promise<SnapshotMap> {
    const result = new Map<string, TokenSnapshot | null>()
    const toFetch: string[] = []
    const shared: [string, Promise<TokenSnapshot | null | undefined>][] = []
    for (const mint of new Set(mints)) {
      const cached = snapshotCache.get(mint)
      const running = pending.get(mint)
      if (cached !== undefined) result.set(mint, cached)
      else if (running) shared.push([mint, running])
      else toFetch.push(mint)
    }
    // Waves of parallel batches; the first failed wave stops the rest so a rejected key or a rate limit is not hammered.
    for (const wave of chunk(chunk(toFetch, MAX_ADDRESSES_PER_REQUEST), MAX_PARALLEL_BATCHES)) {
      const fetched = await Promise.all(wave.map(startBatch))
      for (const batch of fetched) {
        for (const [mint, snapshot] of batch ?? []) result.set(mint, snapshot)
      }
      if (fetched.some((batch) => batch === undefined)) break
    }
    for (const [mint, running] of shared) {
      const snapshot = await running
      if (snapshot !== undefined) result.set(mint, snapshot)
    }
    return result
  }

  async function topPool(mint: string): Promise<string | null> {
    const found = (await snapshots([mint])).get(mint)
    if (found === undefined) throw new UpstreamError('coingecko', 'pool lookup failed')
    return found?.topPoolAddress ?? null
  }

  const minuteCloses = createMinuteCloses({ client, multipliers, topPool, ttlMs, now })

  return {
    snapshots,
    topPool,
    minuteCloses,

    /**
     * The 15 minute candle that starts at `startsAt`, as a list of at most one: empty when the pool has none for that
     * instant, null when the token has no pool. One request for a stock.
     */
    async quarterHourCandle(mint: string, startsAt: Date): Promise<OhlcvCandle[] | null> {
      const pool = await topPool(mint)
      if (pool === null) return null
      const start = Math.floor(startsAt.getTime() / MS_PER_SECOND)
      return quarterHourCache.load(`${mint}:${start}`, async () => {
        const [candles, scaledByMint] = await Promise.all([
          client.poolOhlcv({ pool, mint, ...QUARTER_HOUR, limit: 1, beforeTimestamp: start + 1 }),
          multipliers.read([mint]),
        ])
        const scaled = scaledByMint.get(mint)
        if (scaled === undefined) throw new UpstreamError('solana-rpc', 'the multiplier of the mint is unknown')
        return adjustCandles(
          candles.filter((candle) => candle.time === start),
          scaled,
          QUARTER_HOUR_SECONDS,
          now(),
        )
      })
    },

    async candles(mint: string, timeframe: OhlcvTimeframe): Promise<OhlcvCandle[] | null> {
      const pool = await topPool(mint)
      if (pool === null) return null
      // Each candle is divided by the multipliers of its own time, so a split inside the window is not a jump.
      return candleCache.load(`${mint}:${timeframe}`, async () => {
        const [candles, scaledByMint] = await Promise.all([
          client.poolOhlcv({ pool, mint, ...OHLCV_QUERIES[timeframe] }),
          multipliers.read([mint]),
        ])
        const scaled = scaledByMint.get(mint)
        if (scaled === undefined) throw new UpstreamError('solana-rpc', 'the multiplier of the mint is unknown')
        return adjustCandles(candles, scaled, candleSeconds(timeframe), now())
      })
    },
  }
}
