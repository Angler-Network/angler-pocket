import type { OhlcvCandle } from '@angler-pocket/shared'

import type { AfterHoursDeps } from '../after-hours/deps'
import type { EarningsFiling, SecCompany } from '../sec/client'

/** Everything the earnings events read from outside; live mode, demo mode and the recorder each bring their own. */
export type EarningsDeps = Pick<AfterHoursDeps, 'now' | 'tokens' | 'snapshots' | 'referencePrices'> & {
  /** The SEC company of a ticker, as Angler writes it; null when the SEC does not list it. */
  company(ticker: string): Promise<SecCompany | null>
  /** The earnings releases among the recent filings of a company, newest first. */
  earningsFilings(cik: string): Promise<EarningsFiling[]>
  /** Candles of the token's top pool that reach back to `since`, as fine as the age of `since` allows. Null when there are none. */
  candles(mint: string, since: Date): Promise<OhlcvCandle[] | null>
}
