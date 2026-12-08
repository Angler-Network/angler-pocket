import type { OhlcvCandle } from '@angler-pocket/shared'

import type { Market } from '../coingecko/market'
import type { SnapshotMap } from '../portfolio/types'
import type { DemoDataset } from './load'

export type PortfolioMarket = Pick<Market, 'snapshots' | 'candles'>

/**
 * Snapshots and candles from the recording, in the shapes of the live market. Each series is shifted by the time since
 * it was fetched, so it ends now, and a candle that would start after now is dropped.
 */
export function createDemoPortfolioMarket(data: DemoDataset, now: () => Date): PortfolioMarket {
  return {
    snapshots(mints): Promise<SnapshotMap> {
      return Promise.resolve(new Map(mints.map((mint) => [mint, data.snapshots.get(mint) ?? null])))
    },

    candles(mint, timeframe): Promise<OhlcvCandle[] | null> {
      const series = data.candles.get(mint)?.get(timeframe)
      if (series === undefined) return Promise.resolve(null)
      const nowSeconds = now().getTime() / 1000
      const shift = Math.round(nowSeconds - series.fetchedAt / 1000)
      const candles = series.candles
        .map(([time, open, high, low, close, volume]) => ({ time: time + shift, open, high, low, close, volume }))
        .filter((candle) => candle.time <= nowSeconds)
      return Promise.resolve(candles)
    },
  }
}
