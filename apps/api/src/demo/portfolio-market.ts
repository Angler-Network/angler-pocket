import type { OhlcvCandle } from '@angler-pocket/shared'

import type { Market } from '../coingecko/market'
import type { SnapshotMap } from '../portfolio/types'
import { DEMO_OHLC_SOURCES } from './ohlc-sources'
import type { DemoDataset } from './load'

const MS_PER_SECOND = 1000

export type PortfolioMarket = Pick<Market, 'snapshots' | 'candles'>

/**
 * Snapshots and candles from the recording. Candle times are shifted by the age of the recording, so the chart ends
 * now. Coin OHLC has no volume, so the volume of a candle is 0, and a snapshot has no pool liquidity.
 */
export function createDemoPortfolioMarket(data: DemoDataset, now: () => Date): PortfolioMarket {
  return {
    snapshots(mints): Promise<SnapshotMap> {
      return Promise.resolve(new Map(mints.map((mint) => [mint, data.snapshots.get(mint) ?? null])))
    },

    candles(mint, timeframe): Promise<OhlcvCandle[] | null> {
      const { days, lastCandles } = DEMO_OHLC_SOURCES[timeframe]
      const rows = data.candles.get(mint)?.get(days)
      if (rows === undefined) return Promise.resolve(null)
      const shift = now().getTime() - data.recordedAt
      const candles = rows.map(([time, open, high, low, close]) => ({
        time: Math.floor((time + shift) / MS_PER_SECOND),
        open,
        high,
        low,
        close,
        volume: 0,
      }))
      return Promise.resolve(lastCandles === undefined ? candles : candles.slice(-lastCandles))
    },
  }
}
