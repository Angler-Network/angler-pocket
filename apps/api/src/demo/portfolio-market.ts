import type { OhlcvCandle } from '@angler-pocket/shared'

import type { Market } from '../coingecko/market/market'
import { candleFromRow } from '../coingecko/schemas'
import type { SnapshotMap } from '../core/token-types'
import type { DemoDataset } from './load'

export type PortfolioMarket = Pick<Market, 'snapshots' | 'candles'>

/** Snapshots and candles from the recording, in the shapes of the live market, with the times they were recorded at. */
export function createDemoPortfolioMarket(data: DemoDataset): PortfolioMarket {
  return {
    snapshots(mints): Promise<SnapshotMap> {
      return Promise.resolve(new Map(mints.map((mint) => [mint, data.snapshots.get(mint) ?? null])))
    },

    candles(mint, timeframe): Promise<OhlcvCandle[] | null> {
      const series = data.candles.get(mint)?.get(timeframe)
      return Promise.resolve(series === undefined ? null : series.candles.map((row) => candleFromRow(row)))
    },
  }
}
