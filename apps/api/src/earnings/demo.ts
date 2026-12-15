import { z } from 'zod'

import { tokenRowSchema } from '../after-hours/demo'
import { noReferencePrices } from '../ticker-map/reference-prices'
import { ohlcvRowSchema } from '../coingecko/schemas'
import { readFixture, recordedMarketReads } from '../demo/recorded-reads'
import { fixturesDir, snapshotRowSchema } from '../demo/schema'
import { secSpelling } from '../sec/client'
import type { EarningsDeps } from './deps'

export const EARNINGS_FIXTURE = 'earnings.json'

/**
 * What the earnings events read when the fixtures recorder ran: the companies and their earnings releases, the map rows
 * of their tokens, the snapshots and the hourly candles. `asOf` is a time in the recorded closed period, shortly after
 * the newest release: no company needs to report on the night of the recording, and the demo replays one that did.
 */
export const earningsFixtureSchema = z.object({
  asOf: z.iso.datetime(),
  companies: z.array(z.object({ ticker: z.string(), cik: z.string(), title: z.string() })),
  filings: z.record(
    z.string(),
    z.array(z.object({ accession: z.string(), acceptedAt: z.iso.datetime(), url: z.httpUrl() })),
  ),
  tokens: z.array(tokenRowSchema),
  snapshots: z.array(snapshotRowSchema),
  candles: z.record(z.string(), z.array(ohlcvRowSchema)),
})
export type EarningsFixture = z.infer<typeof earningsFixtureSchema>

export function createDemoEarningsDeps(dir: string = fixturesDir): EarningsDeps {
  const fixture = readFixture(dir, EARNINGS_FIXTURE, earningsFixtureSchema)
  const asOf = new Date(fixture.asOf)

  return {
    ...recordedMarketReads(fixture),
    now: () => asOf,
    // The recording has no reference price: the depth of the pools decides alone.
    referencePrices: noReferencePrices,
    company: (ticker) => {
      const found = fixture.companies.find((company) => secSpelling(company.ticker) === secSpelling(ticker))
      return Promise.resolve(found ? { cik: found.cik, title: found.title } : null)
    },
    earningsFilings: (cik) => Promise.resolve(fixture.filings[cik] ?? []),
  }
}
