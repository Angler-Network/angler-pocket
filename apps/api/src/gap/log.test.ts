import { describe, expect, it } from 'vitest'

import {
  estimateRecordSchema,
  formatLine,
  gradeRecordSchema,
  openDate,
  parseLines,
  trackRecordOf,
  type EstimateRecord,
  type GradeRecord,
} from './log'

const OPEN = '2026-12-14T14:30:00.000Z'
const estimate = (over: Partial<EstimateRecord> = {}): EstimateRecord => ({
  loggedAt: '2026-12-14T13:30:00.000Z',
  ticker: 'NVDA',
  openAt: OPEN,
  closeAt: '2026-12-11T21:00:00.000Z',
  priceAtLastCloseUsd: 100,
  priceNowUsd: 102,
  movePct: 2,
  hoursToOpen: 1,
  gapPct: 1.6,
  lowPct: 0.4,
  highPct: 3.2,
  n: 300,
  bucket: 'up to 2 h',
  modelVersion: 'v1',
  ...over,
})
const grade = (over: Partial<GradeRecord> = {}): GradeRecord => ({
  gradedAt: '2026-12-14T15:00:00.000Z',
  ticker: 'NVDA',
  openAt: OPEN,
  bellPriceUsd: 101,
  ...over,
})

describe('JSON lines', () => {
  it('round-trips a record and skips a line that is not one, counting it', () => {
    const text = `${formatLine(estimate())}\nnot json\n${JSON.stringify({ ticker: 'X' })}\n${formatLine(estimate({ ticker: 'AMD' }))}`
    const { records, skipped } = parseLines(text, estimateRecordSchema)
    expect(records.map((record) => record.ticker)).toEqual(['NVDA', 'AMD'])
    expect(skipped).toBe(2)
    expect(parseLines(formatLine(grade()), gradeRecordSchema).records).toEqual([grade()])
  })

  it('names the file of an open by the UTC date of the bell', () => {
    expect(openDate(new Date(OPEN))).toBe('2026-12-14')
  })
})

describe('trackRecordOf', () => {
  it('grades the last estimate before the bell against the bell price, per ticker and over all', () => {
    const earlier = estimate({ loggedAt: '2026-12-13T10:30:00.000Z', gapPct: -4, lowPct: -6, highPct: -2 })
    const amd = estimate({ ticker: 'AMD', gapPct: -1, lowPct: -2, highPct: 0.5 })
    const record = trackRecordOf([earlier, estimate(), amd], [grade(), grade({ ticker: 'AMD', bellPriceUsd: 101 })])
    // NVDA: estimate +1.6, open +1.0: right direction, error 0.6, inside the range.
    expect(record.byTicker.get('NVDA')).toMatchObject({ n: 1, hitRate: 1, inRangeRate: 1 })
    expect(record.byTicker.get('NVDA')?.meanAbsErrorPct).toBeCloseTo(0.6, 12)
    // AMD: estimate -1.0, open +1.0: wrong direction, error 2.0, outside the range.
    expect(record.byTicker.get('AMD')).toMatchObject({ n: 1, hitRate: 0, inRangeRate: 0 })
    expect(record.all.n).toBe(2)
    expect(record.all.hitRate).toBe(0.5)
    expect(record.all.meanAbsErrorPct).toBeCloseTo(1.3, 12)
  })

  it('leaves out an open with no grade, an estimate logged at or after the bell, and a second grade', () => {
    const late = estimate({ loggedAt: OPEN })
    const second = grade({ gradedAt: '2026-12-14T16:00:00.000Z', bellPriceUsd: 50 })
    expect(trackRecordOf([estimate()], []).all.n).toBe(0)
    expect(trackRecordOf([late], [grade()]).all.n).toBe(0)
    expect(trackRecordOf([estimate()], [second, grade()]).all.meanAbsErrorPct).toBeCloseTo(0.6, 12)
  })

  it('reads BRK.B and BRK-B as one ticker', () => {
    const record = trackRecordOf([estimate({ ticker: 'BRK.B' })], [grade({ ticker: 'BRK-B' })])
    expect(record.all.n).toBe(1)
  })
})
