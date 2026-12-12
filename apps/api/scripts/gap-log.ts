import { boardSchema, nextOpenSchema, type NextOpen } from '@angler-pocket/shared'
import { z } from 'zod'

import { estimateRecordSchema, gradeRecordSchema, type EstimateRecord } from '../src/gap/log'
import { tickerKey } from '../src/ticker-map/rules'
import { appendRecord, listFiles, readRecords } from './gap-log/files'
import {
  estimateRecordOf,
  estimatePath,
  gradePath,
  gradeRecordOf,
  gradesDue,
  isEstimateDue,
  type LogSettings,
} from './gap-log/plan'

/**
 * One run of the log of the next open estimates, started by the `gap-log` workflow. It reads the public API and appends to
 * the files of the `gap-log` branch checked out in GAP_LOG_DIR:
 *
 * 1. Grades: for each estimate whose bell passed by GAP_LOG_GRADE_DELAY_MINUTES and has no grade, the price at the bell.
 * 2. Estimates: while the exchange is closed, for each deep pool stock that is due, its estimate with its inputs.
 *
 * With DRY_RUN=true it prints the lines that it would append and writes nothing.
 */
const env = z
  .object({
    API_URL: z.httpUrl(),
    GAP_LOG_DIR: z.string().min(1),
    DRY_RUN: z.enum(['true', 'false']).default('false'),
    GAP_LOG_INTERVAL_HOURS: z.coerce.number().positive().default(3),
    GAP_LOG_LAST_HOURS: z.coerce.number().positive().default(1),
    GAP_LOG_GRADE_DELAY_MINUTES: z.coerce.number().nonnegative().default(30),
    GAP_LOG_GRADE_DAYS: z.coerce.number().int().positive().default(7),
    REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  })
  .parse(process.env)
const settings: LogSettings = {
  intervalHours: env.GAP_LOG_INTERVAL_HOURS,
  lastHours: env.GAP_LOG_LAST_HOURS,
  gradeDelayMinutes: env.GAP_LOG_GRADE_DELAY_MINUTES,
}
const dryRun = env.DRY_RUN === 'true'
const MS_PER_DAY = 86_400_000

async function getJson<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const response = await fetch(`${env.API_URL.replace(/\/$/, '')}${path}`, {
    signal: AbortSignal.timeout(env.REQUEST_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`${path} responded ${response.status}`)
  return schema.parse(await response.json())
}

const nextOpenOf = (ticker: string): Promise<NextOpen> =>
  getJson(`/stocks/${encodeURIComponent(ticker)}/next-open`, nextOpenSchema)

function record(path: string, line: Parameters<typeof appendRecord>[2]) {
  if (dryRun) console.log(`dry run: would append to ${path}: ${JSON.stringify(line)}`)
  else appendRecord(env.GAP_LOG_DIR, path, line)
}

async function grade(now: Date): Promise<number> {
  const since = now.getTime() - env.GAP_LOG_GRADE_DAYS * MS_PER_DAY
  let written = 0
  for (const file of listFiles(env.GAP_LOG_DIR, 'estimates')) {
    const estimates = readRecords(env.GAP_LOG_DIR, file, estimateRecordSchema).filter(
      (estimate) => Date.parse(estimate.openAt) >= since,
    )
    const first = estimates[0]
    if (first === undefined) continue
    const grades = readRecords(env.GAP_LOG_DIR, gradePath(first.openAt), gradeRecordSchema)
    for (const target of gradesDue(estimates, grades, now, settings)) {
      const answer = await nextOpenOf(target.ticker).catch((error: unknown) => {
        console.warn(`grade ${target.ticker}: ${String(error)}`)
        return null
      })
      const line = answer === null ? null : gradeRecordOf(answer, target, now)
      if (line === null) {
        console.log(`grade ${target.ticker} ${target.openAt}: the price at the bell is not known yet`)
        continue
      }
      record(gradePath(target.openAt), line)
      written += 1
    }
  }
  return written
}

async function estimate(now: Date): Promise<number> {
  const board = await getJson('/after-hours/board', boardSchema)
  if (board.market.isOpen) {
    console.log('the exchange is open: no estimates')
    return 0
  }
  const { nextOpenAt: openAt } = board.market
  if (now.getTime() >= Date.parse(openAt)) throw new Error(`the open ${openAt} has passed: the board is out of date`)
  const logged = readRecords(env.GAP_LOG_DIR, estimatePath(openAt), estimateRecordSchema)
  const byTicker = new Map<string, EstimateRecord[]>()
  for (const record of logged)
    byTicker.set(tickerKey(record.ticker), [...(byTicker.get(tickerKey(record.ticker)) ?? []), record])

  let written = 0
  for (const entry of board.items.filter((item) => item.deepPool)) {
    const answer = await nextOpenOf(entry.ticker).catch((error: unknown) => {
      console.warn(`estimate ${entry.ticker}: ${String(error)}`)
      return null
    })
    if (answer === null) continue
    const line = estimateRecordOf(answer, openAt, now)
    if (line === null) {
      console.log(`estimate ${entry.ticker}: ${answer.status}, not logged`)
      continue
    }
    if (!isEstimateDue(byTicker.get(tickerKey(entry.ticker)) ?? [], line.hoursToOpen, now, settings)) continue
    record(estimatePath(openAt), line)
    written += 1
  }
  return written
}

const now = new Date()
const graded = await grade(now)
const estimated = await estimate(now)
console.log(
  `${dryRun ? 'dry run: ' : ''}${graded} grades and ${estimated} estimates ${dryRun ? 'would be ' : ''}appended`,
)
