import type { GapTrackRecord, NextOpen } from '@angler-pocket/shared'

import { signOf } from '../../../lib/change'

const ESTIMATE_DIGITS = 1
const PERCENT = 100
const MINUTES_PER_HOUR = 60

/** A signed gap with one decimal, for example "+1.8%" or "\u22120.4%". A gap that rounds to zero carries no sign. */
export function formatEstimatePct(percent: number): string {
  const rounded = Number(percent.toFixed(ESTIMATE_DIGITS))
  return `${signOf(rounded)}${Math.abs(rounded).toFixed(ESTIMATE_DIGITS)}%`
}

/** The time to the open, from the hours that the estimate was made at: "in 6 h", "in 25 min". */
export function formatHoursToOpen(hours: number): string {
  if (hours < 1) return `in ${Math.max(1, Math.round(hours * MINUTES_PER_HOUR))} min`
  return `in ${Math.round(hours)} h`
}

type Estimate = NonNullable<NextOpen['estimate']>

/** What the range is made of, in words: "Range from 63 past opens, 2 to 8 h before the open". */
export function rangeBasis(estimate: Pick<Estimate, 'opens' | 'bucket'>): string {
  const opens = estimate.opens === 1 ? '1 past open' : `${estimate.opens} past opens`
  return `Range from ${opens}, ${estimate.bucket} before the open`
}

function describe(record: GapTrackRecord): string {
  const opens = record.n === 1 ? '1 graded open' : `${record.n} graded opens`
  const hit = record.hitRate === null ? '' : `, direction right ${Math.round(record.hitRate * PERCENT)}%`
  const error =
    record.meanAbsErrorPct === null
      ? ''
      : `, off by ${record.meanAbsErrorPct.toFixed(ESTIMATE_DIGITS)} points on average`
  return `${opens}${hit}${error}`
}

/** The track record of the stock; when it has none yet, the one over all stocks; else that no open is graded yet. */
export function trackRecordLine(own: GapTrackRecord, all: GapTrackRecord): string {
  if (own.n > 0) return `Track record: ${describe(own)}`
  if (all.n > 0) return `Track record, all stocks: ${describe(all)}`
  return 'Track record: no graded opens yet'
}
