import type { OhlcvCandle } from '@angler-pocket/shared'

import type { CoingeckoData } from '../coingecko'
import type { StablecoinMints } from '../coingecko/stablecoins'
import { priceFromCandles } from '../coingecko/price-history'
import { NATIVE_COIN_SYMBOLS } from '../solana/constants'
import { UpstreamError } from '../upstream'
import type { Market, PriceSeries } from './market'

const MS_PER_SECOND = 1000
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

/** Live tokens and prices from the Coingecko module. Prices are one hourly series per token, shared by all its items. */
export function createCoingeckoNewsMarket({ market }: CoingeckoData, stablecoins: StablecoinMints): Market {
  return {
    prices: {
      async series({ mint }) {
        return hourlySeries(await market.candles(mint, HOURLY_TIMEFRAME))
      },
    },
    tokens: {
      async byMint(mint) {
        const snapshots = await market.snapshots([mint])
        if (!snapshots.has(mint)) throw new UpstreamError('coingecko', 'token lookup failed')
        const snapshot = snapshots.get(mint)
        if (!snapshot) return null
        const symbol = NATIVE_COIN_SYMBOLS[mint] ?? snapshot.symbol?.toUpperCase() ?? null
        return { mint, symbol, stablecoin: await stablecoins.has(mint) }
      },
    },
  }
}
