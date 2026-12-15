import { createLiveAfterHoursDeps } from '../../../src/wiring/after-hours'
import type { AfterHoursFixture } from '../../../src/demo/after-hours'
import type { AfterHoursDeps } from '../../../src/after-hours/deps'
import type { EquityNewsItem } from '../../../src/after-hours/equity-news'
import { createAfterHoursService } from '../../../src/after-hours/service'
import { createVersionComparison } from '../../../src/after-hours/versions/version-comparison'
import type { CoingeckoData } from '../../../src/coingecko'
import type { Config } from '../../../src/core/config'
import { loadMarketState } from '../../../src/market/state'
import { createLiveSources } from '../../../src/wiring/live-sources'
import type { Fetch } from '../../../src/core/upstream'
import type { KnownSeries } from './charts'
import { recordMarketReads } from './market-reads'

/** Passes every call to the live dependencies and keeps what they answered, as the fixture that the demo replays. */
function recordDeps(live: AfterHoursDeps) {
  let recordedAt = new Date()
  let news: EquityNewsItem[] = []
  const usListed = new Set<string>()
  const reads = recordMarketReads(live)

  const deps: AfterHoursDeps = {
    ...reads.deps,
    referencePrices: live.referencePrices,
    bellCandle: (mint, startsAt) => live.bellCandle(mint, startsAt),
    mappedTokens: () => live.mappedTokens(),
    now() {
      recordedAt = live.now()
      return recordedAt
    },
    async news(from, limit) {
      news = await live.news(from, limit)
      return news
    },
    async isUsListed(ticker) {
      const listed = await live.isUsListed(ticker)
      if (listed) usListed.add(ticker)
      return listed
    },
  }

  return {
    deps,
    /** The news that the feed can use: about a company that the SEC lists. The rest would never be read. */
    fixture(): AfterHoursFixture {
      const used = news.filter((item) => item.entities.some((entity) => usListed.has(entity.canonical_id)))
      return {
        recordedAt: recordedAt.toISOString(),
        news: used,
        usListed: [...usListed].sort(),
        ...reads.recorded(),
      }
    },
  }
}

type AfterHoursRecording = {
  fixture: AfterHoursFixture
  items: number
  closedAtPublish: number
  /** The tokens that the stories of the feed show: each needs a chart. */
  mints: string[]
  /** The hourly candles the feed read, for the 7 d chart of the same tokens. */
  known: KnownSeries
}

/** Runs the live feed once, through the recorder, and returns what it read. The feed must have a closed-hours item. */
export async function recordAfterHours(
  config: Config,
  coingecko: CoingeckoData,
  fetchImpl: Fetch,
): Promise<AfterHoursRecording> {
  const recording = recordDeps(
    createLiveAfterHoursDeps(config, coingecko, createLiveSources(config, fetchImpl), fetchImpl),
  )
  const feed = await createAfterHoursService(
    { ...config, cacheTtlSeconds: 1 },
    recording.deps,
    loadMarketState(),
  ).feed()
  // The comparison of two versions of a stock reads the candles of both; the demo replays them when it answers it.
  const compare = createVersionComparison(recording.deps, config.afterHours)
  const stories = new Map(feed.items.map((item) => [`${item.ticker}:${item.publishedAt}`, item]))
  for (const { ticker, publishedAt } of stories.values()) {
    try {
      await compare(ticker, new Date(publishedAt))
    } catch (error) {
      console.warn(`record after hours: no comparison read for ${ticker} (${String(error)})`)
    }
  }
  const closedAtPublish = feed.items.filter((item) => item.closedAtPublish).length
  if (feed.items.length === 0) throw new Error('the live After Hours feed is empty, so there is nothing to record')
  if (closedAtPublish === 0)
    throw new Error('no item of the live After Hours feed was published while the market was closed')
  const fixture = recording.fixture()
  return {
    fixture,
    items: feed.items.length,
    closedAtPublish,
    mints: [...new Set(feed.items.map((item) => item.token.mint))],
    known: { fetchedAt: fixture.recordedAt, candles: fixture.candles },
  }
}

/** Indented JSON with each candle row on one line, so the file diffs by candle. */
export function fixtureJson(fixture: object): string {
  return JSON.stringify(fixture, null, 2).replace(
    /\[\s*(-?[\d.eE+-]+(?:,\s*-?[\d.eE+-]+)+)\s*\]/g,
    (_, numbers: string) => `[${numbers.replace(/\s+/g, ' ')}]`,
  )
}
