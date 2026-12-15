import type { CoingeckoData } from '../coingecko'
import type { Config } from '../core/config'
import { HOURLY_TIMEFRAME } from '../news/coingecko-market'
import type { LiveSources } from './live-sources'
import { findTokens } from '../ticker-map/build'
import type { Fetch } from '../core/upstream'
import { createDemoAfterHoursDeps } from '../demo/after-hours'
import type { AfterHoursDeps } from '../after-hours/deps'
import { createAnglerEquityNews } from '../after-hours/equity-news'

/** Angler news, the SEC list, the Coingecko ticker map, snapshots and candles. The recorder passes its retrying fetch. */
export function createLiveAfterHoursDeps(
  config: Config,
  { market }: CoingeckoData,
  { sec, tickerMap, reference }: LiveSources,
  fetchImpl: Fetch = fetch,
): AfterHoursDeps {
  const news = createAnglerEquityNews(config, fetchImpl)
  return {
    now: () => new Date(),
    news: (from, limit) => news.latest(from, limit),
    isUsListed: (ticker) => sec.isUsListed(ticker),
    tokens: async (ticker) => findTokens(await tickerMap.get(), ticker),
    mappedTokens: async () => [...(await tickerMap.get()).byTicker.values()].flat(),
    snapshots: (mints) => market.snapshots(mints),
    referencePrices: reference.prices,
    candles: (mint) => market.candles(mint, HOURLY_TIMEFRAME),
    bellCandle: (mint, startsAt) => market.quarterHourCandle(mint, startsAt),
  }
}

/** Demo mode (no live sources) serves the recording; live mode reads the services. */
export function createAfterHoursDeps(
  config: Config,
  coingecko: CoingeckoData,
  sources: LiveSources | null,
): AfterHoursDeps {
  return sources === null ? createDemoAfterHoursDeps() : createLiveAfterHoursDeps(config, coingecko, sources)
}
