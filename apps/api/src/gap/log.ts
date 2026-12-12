import { z } from 'zod'

import type { GapTrackRecord } from '@angler-pocket/shared'

import { tickerKey } from '../ticker-map/rules'
import { gradeEstimate } from './estimate'

/** One estimate as it is appended to `estimates/<open date>.jsonl` of the `gap-log` branch: its inputs and its time, never edited. */
export const estimateRecordSchema = z.object({
  loggedAt: z.iso.datetime(),
  ticker: z.string(),
  openAt: z.iso.datetime(),
  closeAt: z.iso.datetime(),
  priceAtLastCloseUsd: z.number().positive(),
  priceNowUsd: z.number().positive(),
  movePct: z.number(),
  hoursToOpen: z.number().positive(),
  gapPct: z.number(),
  lowPct: z.number(),
  highPct: z.number(),
  n: z.number().int().positive(),
  bucket: z.string(),
  modelVersion: z.string(),
})
export type EstimateRecord = z.infer<typeof estimateRecordSchema>

/** The price at the bell, as it is appended to `grades/<open date>.jsonl` after the open. */
export const gradeRecordSchema = z.object({
  gradedAt: z.iso.datetime(),
  ticker: z.string(),
  openAt: z.iso.datetime(),
  bellPriceUsd: z.number().positive(),
})
export type GradeRecord = z.infer<typeof gradeRecordSchema>

/** The records of a JSON lines file; a line that is not a valid record is skipped and counted. */
export function parseLines<T>(text: string, schema: z.ZodType<T>): { records: T[]; skipped: number } {
  const records: T[] = []
  let skipped = 0
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue
    let json: unknown
    try {
      json = JSON.parse(line)
    } catch {
      skipped += 1
      continue
    }
    const parsed = schema.safeParse(json)
    if (parsed.success) records.push(parsed.data)
    else skipped += 1
  }
  return { records, skipped }
}

export const formatLine = (record: EstimateRecord | GradeRecord) => `${JSON.stringify(record)}\n`

/** The file of an open, named by the UTC date of the bell. */
export const openDate = (openAt: Date | string) => new Date(openAt).toISOString().slice(0, 10)

export const emptyTrackRecord = (): GapTrackRecord => ({
  n: 0,
  hitRate: null,
  meanAbsErrorPct: null,
  inRangeRate: null,
})

const keyOf = (record: { ticker: string; openAt: string }) => `${tickerKey(record.ticker)}|${record.openAt}`

/**
 * The track record per ticker (by `tickerKey`) and over all tickers, from the estimates and the grades. For each ticker and open the estimate
 * that counts is the last one logged before the bell (the one a user saw last); one logged at or after the bell is not an
 * estimate and is ignored. The first grade of an open counts. An open with no grade is not in the record yet.
 */
export function trackRecordOf(
  estimates: readonly EstimateRecord[],
  grades: readonly GradeRecord[],
): { byTicker: ReadonlyMap<string, GapTrackRecord>; all: GapTrackRecord } {
  const lastEstimate = new Map<string, EstimateRecord>()
  for (const estimate of estimates) {
    if (Date.parse(estimate.loggedAt) >= Date.parse(estimate.openAt)) continue
    const known = lastEstimate.get(keyOf(estimate))
    if (known === undefined || Date.parse(estimate.loggedAt) > Date.parse(known.loggedAt)) {
      lastEstimate.set(keyOf(estimate), estimate)
    }
  }
  const firstGrade = new Map<string, GradeRecord>()
  for (const grade of [...grades].sort((a, b) => Date.parse(a.gradedAt) - Date.parse(b.gradedAt))) {
    if (!firstGrade.has(keyOf(grade))) firstGrade.set(keyOf(grade), grade)
  }

  const graded = new Map<string, ReturnType<typeof gradeEstimate>[]>()
  for (const [key, estimate] of lastEstimate) {
    const grade = firstGrade.get(key)
    if (grade === undefined) continue
    const result = gradeEstimate(estimate, grade.bellPriceUsd, estimate.priceAtLastCloseUsd)
    const ticker = tickerKey(estimate.ticker)
    graded.set(ticker, [...(graded.get(ticker) ?? []), result])
  }
  const summarize = (grades: readonly ReturnType<typeof gradeEstimate>[]): GapTrackRecord => {
    if (grades.length === 0) return emptyTrackRecord()
    const share = (count: number) => count / grades.length
    return {
      n: grades.length,
      hitRate: share(grades.filter((grade) => grade.hit).length),
      meanAbsErrorPct: grades.reduce((sum, grade) => sum + grade.absErrorPct, 0) / grades.length,
      inRangeRate: share(grades.filter((grade) => grade.inRange).length),
    }
  }
  return {
    byTicker: new Map([...graded].map(([ticker, results]) => [ticker, summarize(results)])),
    all: summarize([...graded.values()].flat()),
  }
}
