import { createCoingeckoClient } from '../coingecko/client'
import type { CoingeckoData } from '../coingecko'
import type { Config } from '../config'
import { HOURLY_TIMEFRAME } from '../news/coingecko-market'
import { createSecClient } from '../sec/client'
import { findTokens } from '../ticker-map/build'
import { createTickerMap } from '../ticker-map/service'
import type { Fetch } from '../upstream'
import { createDemoAfterHoursDeps } from './demo'
import type { AfterHoursDeps } from './deps'
import { createAnglerEquityNews } from './equity-news'

/** Angler news, the SEC list, the Coingecko ticker map, snapshots and candles. The recorder passes its retrying fetch. */
export function createLiveAfterHoursDeps(
  config: Config,
  { market }: CoingeckoData,
  fetchImpl: Fetch = fetch,
): AfterHoursDeps {
  const news = createAnglerEquityNews(config, fetchImpl)
  const sec = createSecClient(config, fetchImpl)
  const tickerMap = createTickerMap(config, createCoingeckoClient(config, fetchImpl))
  return {
    now: () => new Date(),
    news: (from, limit) => news.latest(from, limit),
    isUsListed: (ticker) => sec.isUsListed(ticker),
    tokens: async (ticker) => findTokens(await tickerMap.get(), ticker),
    snapshots: (mints) => market.snapshots(mints),
    candles: async (mint) => {
      try {
        return await market.candles(mint, HOURLY_TIMEFRAME)
      } catch (error) {
        console.warn(`after hours: no candles for ${mint}: ${error instanceof Error ? error.message : 'unknown error'}`)
        return null
      }
    },
  }
}

/** Demo mode serves the recording; live mode reads the services. */
export function createAfterHoursDeps(config: Config, coingecko: CoingeckoData): AfterHoursDeps {
  return config.demo ? createDemoAfterHoursDeps() : createLiveAfterHoursDeps(config, coingecko)
}
