import { existsSync, readFileSync } from 'node:fs'

import { solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

import { candleRowSchema, fixturesDir, snapshotRowSchema } from '../demo/schema'
import type { TickerMapRow } from '../ticker-map/build'
import { tickerKey } from '../ticker-map/rules'
import type { AfterHoursDeps } from './deps'
import { equityNewsItemSchema } from './equity-news'

export const AFTER_HOURS_FIXTURE = 'after-hours.json'

export const tokenRowSchema = z.object({
  ticker: z.string(),
  mint: solanaAddressSchema,
  symbol: z.string(),
  name: z.string(),
  issuer: z.string(),
  logoUrl: z.url().nullable(),
})

/**
 * What the feed read when the fixtures recorder ran: the news, the SEC answer for each ticker it asked about, the map
 * rows of those tickers, the snapshots and the hourly candles of their tokens. Everything is as of `recordedAt`.
 */
export const afterHoursFixtureSchema = z.object({
  recordedAt: z.iso.datetime(),
  news: z.array(equityNewsItemSchema),
  usListed: z.array(z.string()),
  tokens: z.array(tokenRowSchema),
  snapshots: z.array(snapshotRowSchema),
  candles: z.record(z.string(), z.array(candleRowSchema)),
})
export type AfterHoursFixture = z.infer<typeof afterHoursFixtureSchema>

/** The feed on the recording: the time stands at the recording, so the prices and the market state stay as they were. */
export function createDemoAfterHoursDeps(dir: string = fixturesDir): AfterHoursDeps {
  const path = `${dir}/${AFTER_HOURS_FIXTURE}`
  if (!existsSync(path)) throw new Error(`demo fixtures: ${AFTER_HOURS_FIXTURE} is missing; run record-fixtures`)
  const fixture = afterHoursFixtureSchema.parse(JSON.parse(readFileSync(path, 'utf8')))
  const recordedAt = new Date(fixture.recordedAt)
  const usListed = new Set(fixture.usListed)
  const snapshots = new Map(fixture.snapshots.map((snapshot) => [snapshot.mint, snapshot]))

  return {
    now: () => recordedAt,
    news: (from, limit) =>
      Promise.resolve(
        fixture.news
          .filter((item) => Date.parse(item.published_at) >= from.getTime())
          .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
          .slice(0, limit),
      ),
    isUsListed: (ticker) => Promise.resolve(usListed.has(ticker)),
    tokens: (ticker): Promise<readonly TickerMapRow[]> =>
      Promise.resolve(fixture.tokens.filter((row) => tickerKey(row.ticker) === tickerKey(ticker))),
    snapshots: (mints) =>
      Promise.resolve(
        new Map(mints.flatMap((mint) => (snapshots.has(mint) ? [[mint, snapshots.get(mint) ?? null] as const] : []))),
      ),
    candles: (mint) => {
      const rows = fixture.candles[mint]
      if (!rows?.length) return Promise.resolve(null)
      const candles = rows.map(([time, open, high, low, close, volume]) => ({ time, open, high, low, close, volume }))
      return Promise.resolve(candles.sort((a, b) => a.time - b.time))
    },
  }
}
