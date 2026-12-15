import type { OhlcvCandle } from '@angler-pocket/shared'

import type { Market as CoingeckoMarket } from '../coingecko/market/market'
import type { StablecoinMints } from '../coingecko/stablecoins'
import { priceFromCandles } from '../coingecko/market/price-history'
import type { PriceCheck } from '../stock-guard/price-check'
import type { SnapshotMap } from '../core/token-types'
import { NATIVE_COIN_SYMBOLS } from '../solana/constants'
import { UpstreamError } from '../core/upstream'
import type { Market, PriceSeries } from './market-types'
import type { Company } from './story/names-company'
import { MS_PER_SECOND } from '../core/time'

const HOUR_SECONDS = 3600
// The 7 day window of the Coingecko module is hourly: fine enough for a news reaction, and one call per token.
export const HOURLY_TIMEFRAME = '7d'

/** The prices of a token from its hourly candles: the price at a time, and the latest close. */
export function hourlySeries(candles: OhlcvCandle[] | null): PriceSeries | null {
  const last = candles?.at(-1)
  if (!candles || !last) return null
  return {
    priceAt: (at) => priceFromCandles(candles, Math.floor(at.getTime() / MS_PER_SECOND), HOUR_SECONDS),
    priceNow: last.close,
  }
}

/**
 * Reads of the mints that are asked for in the same turn become one read. The news of a wallet asks about each of its
 * tokens at once, and a read for each would cost two Coingecko requests per token instead of two for all of them.
 */
function inOneRead(read: (mints: string[]) => Promise<SnapshotMap>): (mint: string) => Promise<SnapshotMap> {
  let queued = new Set<string>()
  let batch: Promise<SnapshotMap> | undefined
  return (mint) => {
    queued.add(mint)
    batch ??= Promise.resolve().then(() => {
      const mints = [...queued]
      queued = new Set()
      batch = undefined
      return read(mints)
    })
    return batch
  }
}

/** Live tokens and prices from the Coingecko module. Prices are one hourly series per token, shared by all its items. */
export function createCoingeckoNewsMarket(
  market: CoingeckoMarket,
  stablecoins: StablecoinMints,
  priceMayShow: PriceCheck,
  companyOf: (mint: string) => Promise<Company | null>,
): Market {
  const snapshotOf = inOneRead((mints) => market.snapshots(mints))
  return {
    prices: {
      async series({ mint }) {
        // A tokenized stock with no reliable price has its news without a reaction.
        if (!(await priceMayShow(mint))) return null
        return hourlySeries(await market.candles(mint, HOURLY_TIMEFRAME))
      },
    },
    tokens: {
      async byMint(mint) {
        const snapshots = await snapshotOf(mint)
        if (!snapshots.has(mint)) throw new UpstreamError('coingecko', 'token lookup failed')
        const snapshot = snapshots.get(mint)
        if (!snapshot) return null
        const symbol = NATIVE_COIN_SYMBOLS[mint] ?? snapshot.symbol?.toUpperCase() ?? null
        const company = await companyOf(mint)
        return { mint, symbol, stablecoin: await stablecoins.has(mint), ...(company ? { company } : {}) }
      },
    },
  }
}
