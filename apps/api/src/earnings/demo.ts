import { existsSync, readFileSync } from 'node:fs'

import { z } from 'zod'

import { tokenRowSchema } from '../after-hours/demo'
import { candleRowSchema, fixturesDir, snapshotRowSchema } from '../demo/schema'
import { secSpelling } from '../sec/client'
import { tickerKey } from '../ticker-map/rules'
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
  candles: z.record(z.string(), z.array(candleRowSchema)),
})
export type EarningsFixture = z.infer<typeof earningsFixtureSchema>

export function createDemoEarningsDeps(dir: string = fixturesDir): EarningsDeps {
  const path = `${dir}/${EARNINGS_FIXTURE}`
  if (!existsSync(path)) throw new Error(`demo fixtures: ${EARNINGS_FIXTURE} is missing; run record-fixtures`)
  const fixture = earningsFixtureSchema.parse(JSON.parse(readFileSync(path, 'utf8')))
  const asOf = new Date(fixture.asOf)
  const snapshots = new Map(fixture.snapshots.map((snapshot) => [snapshot.mint, snapshot]))

  return {
    now: () => asOf,
    company: (ticker) => {
      const found = fixture.companies.find((company) => secSpelling(company.ticker) === secSpelling(ticker))
      return Promise.resolve(found ? { cik: found.cik, title: found.title } : null)
    },
    earningsFilings: (cik) => Promise.resolve(fixture.filings[cik] ?? []),
    tokens: (ticker) => Promise.resolve(fixture.tokens.filter((row) => tickerKey(row.ticker) === tickerKey(ticker))),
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
