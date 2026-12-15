import { mkdirSync, renameSync, writeFileSync } from 'node:fs'

import { ohlcvTimeframeSchema, type OhlcvTimeframe } from '@angler-pocket/shared'

import type { Market } from '../../src/coingecko/market'
import type { OhlcvRow } from '../../src/coingecko/schemas'

export type RecordedSeries = { fetchedAt: string; candles: OhlcvRow[] }
/** Hourly candles that a recording read itself: the 7 d series of a chart is these, not a second read of the same pool. */
export type KnownSeries = { fetchedAt: string; candles: Readonly<Record<string, OhlcvRow[]>> }
export type RecordedCharts = Map<string, Partial<Record<OhlcvTimeframe, RecordedSeries>>>

/**
 * The pool OHLCV of every timeframe that the app asks for, for each mint, through the live market: so each candle is per UI
 * token (divided by the multiplier of its own time), as `/tokens/:mint/ohlcv` serves it. A mint without a pool has no chart,
 * live and in the demo alike (404 `no_market`).
 */
export async function recordCharts(
  market: Pick<Market, 'candles'>,
  mints: Iterable<string>,
  known: KnownSeries | null = null,
): Promise<RecordedCharts> {
  const charts: RecordedCharts = new Map()
  for (const mint of new Set(mints)) {
    const byTimeframe: Partial<Record<OhlcvTimeframe, RecordedSeries>> = {}
    for (const timeframe of ohlcvTimeframeSchema.options) {
      // The feed moves are computed from its own hourly candles. A second read of the 7 d series, minutes later, has a
      // different last hour, so the chart and the moves of one story would disagree.
      const own = timeframe === '7d' ? known?.candles[mint] : undefined
      if (known !== null && own !== undefined && own.length > 0) {
        byTimeframe[timeframe] = { fetchedAt: known.fetchedAt, candles: own }
        continue
      }
      const candles = await market.candles(mint, timeframe)
      if (!candles?.length) continue
      byTimeframe[timeframe] = {
        fetchedAt: new Date().toISOString(),
        candles: candles.map((c) => [c.time, c.open, c.high, c.low, c.close, c.volume]),
      }
    }
    if (Object.keys(byTimeframe).length > 0) charts.set(mint, byTimeframe)
    else console.log(`${mint}: no pool OHLCV, no chart`)
  }
  return charts
}

const rows = (candles: OhlcvRow[]) => `[\n${candles.map((row) => `      ${JSON.stringify(row)}`).join(',\n')}\n    ]`

/** One file per mint, each candle row on one line, so the file diffs by candle. */
export const chartJson = (byTimeframe: Partial<Record<OhlcvTimeframe, RecordedSeries>>) =>
  `{\n${Object.entries(byTimeframe)
    .map(
      ([timeframe, series]) =>
        `  "${timeframe}": {\n    "fetchedAt": "${series.fetchedAt}",\n    "candles": ${rows(series.candles)}\n  }`,
    )
    .join(',\n')}\n}`

/** Writes the charts to `<dir>/ohlcv/<mint>.json`; the files of other mints stay. A file appears whole or not at all. */
export function writeCharts(dir: string, charts: RecordedCharts): void {
  mkdirSync(`${dir}/ohlcv`, { recursive: true })
  for (const [mint, byTimeframe] of charts) {
    const path = `${dir}/ohlcv/${mint}.json`
    writeFileSync(`${path}.tmp`, `${chartJson(byTimeframe)}\n`)
    renameSync(`${path}.tmp`, path)
  }
}
