import type { Market } from '../market'
import type { DemoDataset } from './load'

/** Prices and tokens from the recording. A publication time is shifted back to recording time before the lookup. */
export function createDemoMarket(data: DemoDataset, now: () => Date): Market {
  return {
    prices: {
      priceAt({ symbol }, at) {
        const candles = data.candles.get(symbol) ?? []
        const recordedTime = at.getTime() - (now().getTime() - data.recordedAt)
        const candle = candles.findLast((entry) => entry[0] <= recordedTime)
        return Promise.resolve(candle?.[1] ?? null)
      },
      priceNow({ symbol }) {
        return Promise.resolve(data.candles.get(symbol)?.at(-1)?.[4] ?? null)
      },
    },
    tokens: {
      bySymbol: (symbol) => Promise.resolve(data.tokens.find((token) => token.symbol === symbol) ?? null),
      byMint: (mint) => Promise.resolve(data.tokens.find((token) => token.mint === mint) ?? null),
    },
  }
}
