import type { OhlcvCandle } from '@angler-pocket/shared'

import { createLiveAfterHoursDeps } from '../../src/after-hours/create-deps'
import type { AfterHoursFixture } from '../../src/after-hours/demo'
import type { AfterHoursDeps } from '../../src/after-hours/deps'
import type { EquityNewsItem } from '../../src/after-hours/equity-news'
import { createAfterHoursService } from '../../src/after-hours/service'
import type { CoingeckoData } from '../../src/coingecko'
import type { Config } from '../../src/config'
import { loadMarketState } from '../../src/market/state'
import type { TokenSnapshot } from '../../src/portfolio/types'
import type { TickerMapRow } from '../../src/ticker-map/build'
import type { Fetch } from '../../src/upstream'

/** Passes every call to the live dependencies and keeps what they answered, as the fixture that the demo replays. */
export function recordDeps(live: AfterHoursDeps) {
  let recordedAt = new Date()
  let news: EquityNewsItem[] = []
  const usListed = new Set<string>()
  const tokens = new Map<string, TickerMapRow>()
  const snapshots = new Map<string, TokenSnapshot>()
  const candles = new Map<string, OhlcvCandle[]>()

  const deps: AfterHoursDeps = {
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
    async tokens(ticker) {
      const rows = await live.tokens(ticker)
      for (const row of rows) tokens.set(row.mint, row)
      return rows
    },
    async snapshots(mints) {
      const found = await live.snapshots(mints)
      for (const [mint, snapshot] of found) if (snapshot) snapshots.set(mint, snapshot)
      return found
    },
    async candles(mint) {
      const found = await live.candles(mint)
      if (found?.length) candles.set(mint, found)
      return found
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
        tokens: [...tokens.values()],
        snapshots: [...snapshots.values()],
        candles: Object.fromEntries(
          [...candles].map(([mint, rows]) => [
            mint,
            rows.map((c) => [c.time, c.open, c.high, c.low, c.close, c.volume] as const),
          ]),
        ),
      }
    },
  }
}

export type AfterHoursRecording = {
  fixture: AfterHoursFixture
  items: number
  closedAtPublish: number
}

/** Runs the live feed once, through the recorder, and returns what it read. The feed must have a closed-hours item. */
export async function recordAfterHours(
  config: Config,
  coingecko: CoingeckoData,
  fetchImpl: Fetch,
): Promise<AfterHoursRecording> {
  const recording = recordDeps(createLiveAfterHoursDeps(config, coingecko, fetchImpl))
  const feed = await createAfterHoursService(
    { ...config, cacheTtlSeconds: 1 },
    recording.deps,
    loadMarketState(),
  ).feed()
  const closedAtPublish = feed.items.filter((item) => item.closedAtPublish).length
  if (feed.items.length === 0) throw new Error('the live After Hours feed is empty, so there is nothing to record')
  if (closedAtPublish === 0)
    throw new Error('no item of the live After Hours feed was published while the market was closed')
  return { fixture: recording.fixture(), items: feed.items.length, closedAtPublish }
}

/** Indented JSON with each candle row on one line, so the file diffs by candle. */
export function fixtureJson(fixture: AfterHoursFixture): string {
  return JSON.stringify(fixture, null, 2).replace(
    /\[\s*(-?[\d.eE+-]+(?:,\s*-?[\d.eE+-]+)+)\s*\]/g,
    (_, numbers: string) => `[${numbers.replace(/\s+/g, ' ')}]`,
  )
}
