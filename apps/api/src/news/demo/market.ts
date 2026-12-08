import { NEWS_PRICE_DAYS } from '../../demo/ohlc-sources'
import type { Market } from '../market'
import type { DemoDataset } from '../../demo/load'

/** Prices and tokens from the recording. A publication time is shifted back to recording time before the lookup. */
export function createDemoMarket(data: DemoDataset, now: () => Date): Market {
  return {
    prices: {
      series({ mint }) {
        const candles = data.candles.get(mint)?.get(NEWS_PRICE_DAYS)
        const priceNow = candles?.at(-1)?.[4] ?? null
        if (!candles) return Promise.resolve(null)
        return Promise.resolve({
          priceAt(at) {
            const recordedTime = at.getTime() - (now().getTime() - data.recordedAt)
            return candles.findLast((entry) => entry[0] <= recordedTime)?.[1] ?? null
          },
          priceNow,
        })
      },
    },
    tokens: {
      byMint(mint) {
        const token = data.tokens.find((entry) => entry.mint === mint)
        return Promise.resolve(token ? { mint, symbol: token.symbol, stablecoin: token.stablecoin } : null)
      },
    },
  }
}
