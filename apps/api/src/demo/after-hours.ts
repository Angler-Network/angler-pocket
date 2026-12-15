import { solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

import { noReferencePrices } from '../ticker-map/reference-prices'
import { ohlcvRowSchema } from '../coingecko/schemas'
import { readFixture, recordedMarketReads } from './recorded-reads'
import { fixturesDir, snapshotRowSchema } from './schema'
import type { AfterHoursDeps } from '../after-hours/deps'
import { equityNewsItemSchema } from '../after-hours/equity-news'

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
  candles: z.record(z.string(), z.array(ohlcvRowSchema)),
})
export type AfterHoursFixture = z.infer<typeof afterHoursFixtureSchema>

/** The feed on the recording: the time stands at the recording, so the prices and the market state stay as they were. */
export function createDemoAfterHoursDeps(dir: string = fixturesDir): AfterHoursDeps {
  const fixture = readFixture(dir, AFTER_HOURS_FIXTURE, afterHoursFixtureSchema)
  const recordedAt = new Date(fixture.recordedAt)
  const usListed = new Set(fixture.usListed)

  return {
    ...recordedMarketReads(fixture),
    now: () => recordedAt,
    // The recording holds hourly candles only: the moves around the bell are left out, not guessed from them.
    bellCandle: () => Promise.resolve(null),
    // The recording holds the stocks that the feed read, so the board and the search have those.
    mappedTokens: () => Promise.resolve(fixture.tokens),
    // The recording has no reference price: the depth of the pools decides alone.
    referencePrices: noReferencePrices,
    news: (from, limit) =>
      Promise.resolve(
        fixture.news
          .filter((item) => Date.parse(item.published_at) >= from.getTime())
          .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
          .slice(0, limit),
      ),
    isUsListed: (ticker) => Promise.resolve(usListed.has(ticker)),
  }
}
