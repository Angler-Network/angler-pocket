import { tickerKey } from '@angler-pocket/shared'
import { existsSync, readFileSync } from 'node:fs'

import type { z } from 'zod'

import type { AfterHoursDeps } from '../after-hours/deps'
import { candleFromRow, type OhlcvRow } from '../coingecko/schemas'
import type { TickerMapRow } from '../ticker-map/build'
import type { SnapshotRow } from './schema'

/** Reads and validates one recorded fixture file; a missing file names the recorder that makes it. */
export function readFixture<T>(dir: string, file: string, schema: z.ZodType<T>): T {
  const path = `${dir}/${file}`
  if (!existsSync(path)) throw new Error(`demo fixtures: ${file} is missing; run record-fixtures`)
  return schema.parse(JSON.parse(readFileSync(path, 'utf8')))
}

type RecordedMarket = {
  tokens: readonly TickerMapRow[]
  snapshots: readonly SnapshotRow[]
  candles: Readonly<Record<string, readonly OhlcvRow[]>>
}

/** The token, snapshot and candle reads of the feeds, answered from a recording. */
export function recordedMarketReads(fixture: RecordedMarket): Pick<AfterHoursDeps, 'tokens' | 'snapshots' | 'candles'> {
  const snapshots = new Map(fixture.snapshots.map((snapshot) => [snapshot.mint, snapshot]))

  return {
    tokens: (ticker) => Promise.resolve(fixture.tokens.filter((row) => tickerKey(row.ticker) === tickerKey(ticker))),
    // A mint without a recorded snapshot had no pool data when it was recorded.
    snapshots: (mints) => Promise.resolve(new Map(mints.map((mint) => [mint, snapshots.get(mint) ?? null] as const))),
    candles: (mint) => {
      const rows = fixture.candles[mint]
      if (!rows?.length) return Promise.resolve(null)
      return Promise.resolve(rows.map((row) => candleFromRow(row)).sort((a, b) => a.time - b.time))
    },
  }
}
