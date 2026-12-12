import type { NextOpen } from '@angler-pocket/shared'

import { openDate, type EstimateRecord, type GradeRecord } from '../../src/gap/log'
import { tickerKey } from '../../src/ticker-map/rules'

const MS_PER_HOUR = 3_600_000
const MS_PER_MINUTE = 60_000

export type LogSettings = {
  /** A stock gets an estimate in the log when none was logged for this open in this many hours. */
  intervalHours: number
  /** And once more when the open is this close, if none was logged that close yet. */
  lastHours: number
  /** An open is graded this long after the bell. */
  gradeDelayMinutes: number
}

/**
 * Whether the estimate of a stock for an open is due, from what the log already holds for that stock and open. A run that is
 * late or missed makes the next one log: the file decides, not the clock.
 */
export function isEstimateDue(
  logged: readonly EstimateRecord[],
  hoursToOpen: number,
  now: Date,
  settings: LogSettings,
): boolean {
  if (logged.length === 0) return true
  const last = Math.max(...logged.map((record) => Date.parse(record.loggedAt)))
  const lastHourDone = logged.some((record) => record.hoursToOpen <= settings.lastHours)
  if (hoursToOpen <= settings.lastHours) return !lastHourDone
  return now.getTime() - last >= settings.intervalHours * MS_PER_HOUR
}

/**
 * The record of an estimate, or null when it must not be logged: no estimate, not for this open, or the open has passed.
 * An estimate that is logged is always from before the bell: the log is what proves it.
 */
export function estimateRecordOf(answer: NextOpen, openAt: string, now: Date): EstimateRecord | null {
  if (answer.status !== 'estimate' || answer.estimate === null || answer.inputs === null) return null
  if (answer.market.nextOpenAt !== openAt || now.getTime() >= Date.parse(openAt)) return null
  return {
    loggedAt: now.toISOString(),
    ticker: answer.ticker,
    openAt,
    closeAt: answer.market.lastCloseAt,
    priceAtLastCloseUsd: answer.inputs.priceAtLastCloseUsd,
    priceNowUsd: answer.inputs.priceNowUsd,
    movePct: answer.inputs.movePct,
    hoursToOpen: answer.inputs.hoursToOpen,
    gapPct: answer.estimate.gapPct,
    lowPct: answer.estimate.lowPct,
    highPct: answer.estimate.highPct,
    n: answer.estimate.n,
    bucket: answer.estimate.bucket,
    modelVersion: answer.inputs.modelVersion,
  }
}

export type GradeTarget = { ticker: string; openAt: string }

/** The stocks with an estimate for an open that has passed by the grade delay and no grade yet. */
export function gradesDue(
  estimates: readonly EstimateRecord[],
  grades: readonly GradeRecord[],
  now: Date,
  settings: LogSettings,
): GradeTarget[] {
  const graded = new Set(grades.map((grade) => `${tickerKey(grade.ticker)}|${grade.openAt}`))
  const due = new Map<string, GradeTarget>()
  for (const estimate of estimates) {
    const key = `${tickerKey(estimate.ticker)}|${estimate.openAt}`
    const ready = now.getTime() >= Date.parse(estimate.openAt) + settings.gradeDelayMinutes * MS_PER_MINUTE
    if (ready && !graded.has(key)) due.set(key, { ticker: estimate.ticker, openAt: estimate.openAt })
  }
  return [...due.values()]
}

/** The grade of a target from the answer of the API, or null when the price at that bell is not known. */
export function gradeRecordOf(answer: NextOpen, target: GradeTarget, now: Date): GradeRecord | null {
  if (answer.lastOpen.at !== target.openAt || answer.lastOpen.priceUsd === null) return null
  if (now.getTime() < Date.parse(target.openAt)) return null
  return {
    gradedAt: now.toISOString(),
    ticker: target.ticker,
    openAt: target.openAt,
    bellPriceUsd: answer.lastOpen.priceUsd,
  }
}

export const estimatePath = (openAt: string) => `estimates/${openDate(openAt)}.jsonl`
export const gradePath = (openAt: string) => `grades/${openDate(openAt)}.jsonl`
