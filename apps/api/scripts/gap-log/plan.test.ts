import type { NextOpen } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import type { EstimateRecord, GradeRecord } from '../../src/gap/log'
import {
  estimatePath,
  estimateRecordOf,
  gradePath,
  gradeRecordOf,
  gradesDue,
  isEstimateDue,
  type LogSettings,
} from './plan'

const OPEN = '2026-12-14T14:30:00.000Z'
const settings: LogSettings = { intervalHours: 3, lastHours: 1, gradeDelayMinutes: 30 }
const at = (iso: string) => new Date(iso)

const answer = (over: Partial<NextOpen> = {}): NextOpen => ({
  ticker: 'NVDA',
  asOf: '2026-12-14T10:00:00.000Z',
  market: {
    exchange: 'XNYS',
    isOpen: false,
    lastCloseAt: '2026-12-11T21:00:00.000Z',
    lastOpenAt: '2026-12-11T14:30:00.000Z',
    nextOpenAt: OPEN,
    nextCloseAt: '2026-12-14T21:00:00.000Z',
  },
  status: 'estimate',
  estimate: { gapPct: 1.6, lowPct: 0.4, highPct: 3.2, n: 300, opens: 63, bucket: '2 to 8 h' },
  inputs: { priceAtLastCloseUsd: 100, priceNowUsd: 103, movePct: 3, hoursToOpen: 4.5, modelVersion: 'v1' },
  lastOpen: { at: '2026-12-11T14:30:00.000Z', priceUsd: 101 },
  trackRecord: {
    ticker: { n: 0, hitRate: null, meanAbsErrorPct: null, inRangeRate: null },
    all: { n: 0, hitRate: null, meanAbsErrorPct: null, inRangeRate: null },
  },
  ...over,
})

const logged = (loggedAt: string, hoursToOpen: number): EstimateRecord => ({
  ...(estimateRecordOf(answer(), OPEN, at('2026-12-14T10:00:00Z')) as EstimateRecord),
  loggedAt,
  hoursToOpen,
})

describe('which estimates are due', () => {
  it('logs the first one, then one every interval, and one more in the last hour', () => {
    const first = logged('2026-12-14T06:00:00.000Z', 8.5)
    expect(isEstimateDue([], 20, at('2026-12-13T18:30:00Z'), settings)).toBe(true)
    expect(isEstimateDue([first], 8, at('2026-12-14T08:30:00Z'), settings)).toBe(false)
    expect(isEstimateDue([first], 5.5, at('2026-12-14T09:00:00Z'), settings)).toBe(true)
    expect(isEstimateDue([first], 0.9, at('2026-12-14T13:36:00Z'), settings)).toBe(true)
  })

  it('logs the last hour once, and logs it late rather than not at all', () => {
    const early = logged('2026-12-14T12:00:00.000Z', 2.5)
    const lastHour = logged('2026-12-14T13:40:00.000Z', 0.8)
    expect(isEstimateDue([early, lastHour], 0.4, at('2026-12-14T14:06:00Z'), settings)).toBe(false)
    expect(isEstimateDue([early], 0.2, at('2026-12-14T14:18:00Z'), settings)).toBe(true)
  })
})

describe('the record of an estimate', () => {
  it('holds the inputs and the time, and names the file of the open', () => {
    const line = estimateRecordOf(answer(), OPEN, at('2026-12-14T10:00:00Z'))
    expect(line).toMatchObject({
      loggedAt: '2026-12-14T10:00:00.000Z',
      ticker: 'NVDA',
      openAt: OPEN,
      priceAtLastCloseUsd: 100,
      priceNowUsd: 103,
      gapPct: 1.6,
      modelVersion: 'v1',
    })
    expect(estimatePath(OPEN)).toBe('estimates/2026-12-14.jsonl')
    expect(gradePath(OPEN)).toBe('grades/2026-12-14.jsonl')
  })

  it('refuses once the open has passed, for another open, and when there is no estimate', () => {
    expect(estimateRecordOf(answer(), OPEN, at(OPEN))).toBeNull()
    expect(estimateRecordOf(answer(), OPEN, at('2026-12-14T15:00:00Z'))).toBeNull()
    expect(estimateRecordOf(answer(), '2026-12-15T14:30:00.000Z', at('2026-12-14T10:00:00Z'))).toBeNull()
    expect(
      estimateRecordOf(
        answer({ status: 'not-enough-data', estimate: null, inputs: null }),
        OPEN,
        at('2026-12-14T10:00:00Z'),
      ),
    ).toBeNull()
  })
})

describe('grades', () => {
  const estimate = logged('2026-12-14T13:40:00.000Z', 0.8)
  const target = { ticker: 'NVDA', openAt: OPEN }
  const after = answer({ lastOpen: { at: OPEN, priceUsd: 101.5 } })

  it('are due once the delay after the bell has passed and there is no grade', () => {
    expect(gradesDue([estimate], [], at('2026-12-14T14:45:00Z'), settings)).toEqual([])
    expect(gradesDue([estimate, estimate], [], at('2026-12-14T15:00:00Z'), settings)).toEqual([target])
    const done: GradeRecord = {
      gradedAt: '2026-12-14T15:00:00.000Z',
      ticker: 'NVDA',
      openAt: OPEN,
      bellPriceUsd: 101.5,
    }
    expect(gradesDue([estimate], [done], at('2026-12-14T16:00:00Z'), settings)).toEqual([])
  })

  it('take the price at the bell of that open only, and only once it is known', () => {
    expect(gradeRecordOf(after, target, at('2026-12-14T15:00:00Z'))).toEqual({
      gradedAt: '2026-12-14T15:00:00.000Z',
      ticker: 'NVDA',
      openAt: OPEN,
      bellPriceUsd: 101.5,
    })
    expect(gradeRecordOf(answer(), target, at('2026-12-14T15:00:00Z'))).toBeNull()
    expect(
      gradeRecordOf(answer({ lastOpen: { at: OPEN, priceUsd: null } }), target, at('2026-12-14T15:00:00Z')),
    ).toBeNull()
  })
})
