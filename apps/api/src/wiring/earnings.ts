import type { CoingeckoData } from '../coingecko'
import { HOURLY_TIMEFRAME } from '../news/coingecko-market'
import type { LiveSources } from './live-sources'
import { findTokens } from '../ticker-map/build'
import { createDemoEarningsDeps } from '../demo/earnings'
import type { EarningsDeps } from '../earnings/deps'

// The 24 hour window has a candle every 15 minutes, as fine as the history of Coingecko goes for a release of today.
const FINE_TIMEFRAME = '24h'
const MS_PER_DAY = 86_400_000

/** The SEC for the companies and their filings, Coingecko for the tokens and their prices. */
export function createLiveEarningsDeps(
  { market }: CoingeckoData,
  { sec, tickerMap, reference }: LiveSources,
): EarningsDeps {
  return {
    now: () => new Date(),
    company: (ticker) => sec.company(ticker),
    earningsFilings: (cik) => sec.earningsFilings(cik),
    tokens: async (ticker) => findTokens(await tickerMap.get(), ticker),
    snapshots: (mints) => market.snapshots(mints),
    referencePrices: reference.prices,
    candles: (mint, since) =>
      market.candles(mint, Date.now() - since.getTime() < MS_PER_DAY ? FINE_TIMEFRAME : HOURLY_TIMEFRAME),
  }
}

/** Demo mode replays the recording; live mode reads the services. */
export function createEarningsDeps(coingecko: CoingeckoData, sources: LiveSources | null): EarningsDeps {
  return sources === null ? createDemoEarningsDeps() : createLiveEarningsDeps(coingecko, sources)
}
