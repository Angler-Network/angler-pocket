import type { OhlcvCandle } from '@angler-pocket/shared'

import type { ReferencePrices } from '../ticker-map/reference-prices'
import type { SnapshotMap } from '../core/token-types'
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
  /** Every tokenized stock of the ticker map: what the board lists and the search looks through. */
  mappedTokens(): Promise<readonly TickerMapRow[]>
  snapshots(mints: readonly string[]): Promise<SnapshotMap>
  /** The Coingecko all-venue price of the stock of each mint, to check the pool price against. Empty when there is none (demo mode). */
  referencePrices: ReferencePrices
  /** Hourly candles of the last 7 days from the top pool of the token. Null when there are none; throws when the read fails. */
  candles(mint: string): Promise<OhlcvCandle[] | null>
  /**
   * The 15 minute candle that starts at `startsAt` (an opening bell), as a list of at most one; its open is the price at
   * the bell. Empty when the pool has none, null when the token has no pool; throws when the read fails.
   */
  bellCandle(mint: string, startsAt: Date): Promise<OhlcvCandle[] | null>
}
