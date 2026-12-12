import type { GapModel } from '../../src/gap/model'
import { bucketLabel } from '../../src/gap/buckets'

const PERCENT = 100
const pct = (value: number | null) => (value === null ? '–' : `${(value * PERCENT).toFixed(0)}%`)
const mae = (value: number | undefined) => (value === undefined ? '–' : `${value.toFixed(2)}%`)

/** The out-of-sample scores of each bucket as a Markdown table: the one printed by the fit and kept in the README. */
export function scoreTable(model: GapModel): string {
  const edges = model.settings.bucketEdgesHours
  const rows = model.buckets.map((bucket, index) => {
    const { scores } = bucket
    return [
      bucketLabel(index, edges),
      `${bucket.testSamples} (${bucket.testSessions} opens)`,
      mae(scores?.model.mae),
      mae(scores?.noGap.mae),
      mae(scores?.moveSoFar.mae),
      pct(scores?.model.hitRate ?? null),
      pct(scores?.moveSoFar.hitRate ?? null),
      bucket.hasEstimate ? 'yes' : 'not enough data',
    ]
  })
  const head = [
    'Hours to the open',
    'Test samples',
    'Model error',
    'No-gap error',
    'Move-so-far error',
    'Model direction',
    'Move-so-far direction',
    'Estimate',
  ]
  const line = (cells: readonly string[]) => `| ${cells.join(' | ')} |`
  return [line(head), line(head.map(() => '---')), ...rows.map(line)].join('\n')
}

/** The lines under the table: what the data was and what was left out. */
export function dataSummary(model: GapModel): string {
  const { data } = model
  return (
    `${data.tokens} tokens, ${data.sessions} opens from ${data.from.slice(0, 10)} to ${data.to.slice(0, 10)}: ` +
    `${data.trainSessions} to fit on, the newest ${data.testSessions} to test on; ` +
    `${data.leftOut} opens left out for a move above ${model.settings.maxAbsMovePct}%. Version ${model.version}.`
  )
}
