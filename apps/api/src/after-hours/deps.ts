import type { OhlcvCandle } from '@angler-pocket/shared'

import type { SnapshotMap } from '../portfolio/types'
import type { TickerMapRow } from '../ticker-map/build'
import type { EquityNewsItem } from './equity-news'

/** Everything the feed reads from outside. Live mode, demo mode and the fixtures recorder each bring their own. */
export type AfterHoursDeps = {
  now(): Date
  /** The newest news since `from`, at most `limit` items, newest first. */
  news(from: Date, limit: number): Promise<EquityNewsItem[]>
  /** The ticker, as Angler writes it, is a US listing. */
  isUsListed(ticker: string): Promise<boolean>
  /** The tokenized stocks of a ticker, the other spellings of a share class included. */
  tokens(ticker: string): Promise<readonly TickerMapRow[]>
  snapshots(mints: readonly string[]): Promise<SnapshotMap>
  /** Hourly candles of the last 7 days from the top pool of the token. Null when there are none; throws when the read fails. */
  candles(mint: string): Promise<OhlcvCandle[] | null>
}
