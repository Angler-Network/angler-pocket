import type { GapTrackRecord } from '@angler-pocket/shared'

import { TtlCache } from '../core/cache'
import { tickerKey } from '../ticker-map/rules'
import {
  emptyTrackRecord,
  estimateRecordSchema,
  gradeRecordSchema,
  openDate,
  parseLines,
  trackRecordOf,
  type EstimateRecord,
  type GradeRecord,
} from './log'

const MS_PER_DAY = 86_400_000
const MS_PER_SECOND = 1000
const HTTP_NOT_FOUND = 404
const CACHE_KEY = 'track-record'

type GetUrl = (url: string, init: RequestInit) => Promise<Response>

export type TrackRecords = { ticker(ticker: string): Promise<GapTrackRecord>; all(): Promise<GapTrackRecord> }

type Settings = {
  /** The raw files of the `gap-log` branch. Unset: the track record is empty. */
  url: string | undefined
  ttlSeconds: number
  lookbackDays: number
  /** The bells of the exchange, in ms. Only these dates have files. */
  opens: readonly number[]
  timeoutMs: number
}

async function readFile(fetchImpl: GetUrl, url: string, timeoutMs: number): Promise<string> {
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) })
  if (response.status === HTTP_NOT_FOUND) return ''
  if (!response.ok) throw new Error(`${url} responded ${response.status}`)
  return response.text()
}

/**
 * The track record, read from the raw files of the `gap-log` branch: the grades of the opens in the look-back window, and
 * the estimates of the opens that have a grade. A file that does not exist is an open with no log. When the branch cannot
 * be read the record is empty for a short while, not an error of the route: the estimate does not depend on it.
 */
export function createTrackRecords(
  settings: Settings,
  fetchImpl: GetUrl = fetch,
  now: () => number = Date.now,
): TrackRecords {
  const cache = new TtlCache<Awaited<ReturnType<typeof read>>>(settings.ttlSeconds * MS_PER_SECOND, now)
  const empty = { byTicker: new Map<string, GapTrackRecord>(), all: emptyTrackRecord() }

  async function read() {
    if (settings.url === undefined) return empty
    const since = now() - settings.lookbackDays * MS_PER_DAY
    const dates = [
      ...new Set(
        settings.opens.filter((open) => open >= since && open < now()).map((open) => openDate(new Date(open))),
      ),
    ]
    const fetchText = (path: string) => readFile(fetchImpl, `${settings.url}/${path}`, settings.timeoutMs)
    const estimates: EstimateRecord[] = []
    const grades: GradeRecord[] = []
    for (const date of dates) {
      const gradeLines = parseLines(await fetchText(`grades/${date}.jsonl`), gradeRecordSchema)
      if (gradeLines.records.length === 0) continue
      grades.push(...gradeLines.records)
      estimates.push(...parseLines(await fetchText(`estimates/${date}.jsonl`), estimateRecordSchema).records)
    }
    return trackRecordOf(estimates, grades)
  }

  async function cached() {
    let failed = false
    const result = await cache
      .load(CACHE_KEY, read, () => !failed)
      .catch((error: unknown) => {
        failed = true
        console.warn(`gap log: the track record is not available (${String(error)})`)
        return empty
      })
    return result
  }

  return {
    ticker: async (ticker) => (await cached()).byTicker.get(tickerKey(ticker)) ?? emptyTrackRecord(),
    all: async () => (await cached()).all,
  }
}
