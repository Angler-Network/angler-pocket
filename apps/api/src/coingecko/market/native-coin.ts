import type { Config } from '../../core/config'
import type { TokenSnapshot } from '../../core/token-types'
import { createRefreshing } from '../../core/refreshing'
import { WSOL_MINT } from '../../solana/constants'
import { UpstreamError } from '../../core/upstream'
import type { CoingeckoClient } from '../client'
import { MS_PER_SECOND } from '../../core/time'

type TokenPool = Awaited<ReturnType<CoingeckoClient['tokenPools']>>[number]
type PricedPool = { address: string; reserveUsd: number | null }

function poolAddress(id: string): string {
  return id.slice(id.indexOf('_') + 1)
}

function priceOfSide(pool: TokenPool, mint: string): number | null {
  const { base_token: base, quote_token: quote } = pool.relationships
  if (poolAddress(base.data.id) === mint) return pool.attributes.base_token_price_usd ?? null
  if (poolAddress(quote.data.id) === mint) return pool.attributes.quote_token_price_usd ?? null
  return null
}

/**
 * The deepest pool whose price of `mint` is within `maxGapPct` of `priceUsd`, or null when none is. A pool against a
 * worthless token can report a huge reserve with a price far off the market; the price check leaves it out.
 */
export function choosePricedPool(
  pools: readonly TokenPool[],
  mint: string,
  priceUsd: number,
  maxGapPct: number,
): PricedPool | null {
  let best: PricedPool | null = null
  for (const pool of pools) {
    const price = priceOfSide(pool, mint)
    if (price === null || Math.abs(price / priceUsd - 1) * 100 > maxGapPct) continue
    const reserveUsd = pool.attributes.reserve_in_usd ?? null
    if (best === null || (reserveUsd ?? 0) > (best.reserveUsd ?? 0))
      best = { address: poolAddress(pool.id), reserveUsd }
  }
  return best
}

export type NativeCoin = ReturnType<typeof createNativeCoin>

/**
 * SOL (and wrapped SOL, the same mint for Coingecko) is priced from the coin price over all its markets, not from the
 * onchain price of the wrapped mint: that one follows pools against worthless tokens that report huge reserves. The
 * candles come from the deepest pool whose price agrees with the coin price. When the coin price cannot be read, the
 * onchain snapshot is kept.
 */
export function createNativeCoin(
  { nativeCoin }: Pick<Config, 'nativeCoin'>,
  client: Pick<CoingeckoClient, 'nativeCoinId' | 'coinPrice' | 'tokenPools'>,
  now: () => number = Date.now,
) {
  const ttlMs = nativeCoin.poolTtlSeconds * MS_PER_SECOND
  const coinId = createRefreshing({
    label: 'native coin id',
    ttlMs,
    now,
    build: async () => {
      const id = await client.nativeCoinId()
      if (id === null) throw new UpstreamError('coingecko', 'the network has no native coin')
      return id
    },
  })
  let pool: { value: PricedPool | null; expiresAt: number } | undefined

  async function candlePool(priceUsd: number): Promise<PricedPool | null> {
    if (pool !== undefined && pool.expiresAt > now()) return pool.value
    const value = choosePricedPool(await client.tokenPools(WSOL_MINT), WSOL_MINT, priceUsd, nativeCoin.maxPoolGapPct)
    if (value === null) console.warn('no pool of wrapped SOL agrees with the SOL price, so SOL has no candles')
    pool = { value, expiresAt: now() + ttlMs }
    return value
  }

  return {
    mint: WSOL_MINT,

    async snapshot(onchain: TokenSnapshot): Promise<TokenSnapshot> {
      try {
        const price = await client.coinPrice(await coinId.get())
        if (price === null) throw new UpstreamError('coingecko', 'the native coin has no price')
        const chosen = await candlePool(price.priceUsd)
        return {
          ...onchain,
          priceUsd: price.priceUsd,
          rawPriceUsd: price.priceUsd,
          change24hPct: price.change24hPct,
          reserveUsd: chosen?.reserveUsd ?? null,
          topPoolAddress: chosen?.address ?? null,
          topPoolReserveUsd: chosen?.reserveUsd ?? null,
        }
      } catch (error) {
        console.warn(`SOL price failed, the onchain one is kept: ${error instanceof Error ? error.message : 'unknown'}`)
        return onchain
      }
    },
  }
}
