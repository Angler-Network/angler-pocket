import { describe, expect, it } from 'vitest'

import { formatEstimatePct, formatHoursToOpen, rangeBasis, trackRecordLine } from './next-open-copy'

const none = { n: 0, hitRate: null, meanAbsErrorPct: null, inRangeRate: null }

describe('the copy of the next open card', () => {
  it('signs the gap and the range, and gives a gap that rounds to zero no sign', () => {
    expect(formatEstimatePct(1.84)).toBe('+1.8%')
    expect(formatEstimatePct(-0.44)).toBe('−0.4%')
    expect(formatEstimatePct(-0.04)).toBe('0.0%')
    expect(formatEstimatePct(0)).toBe('0.0%')
  })

  it('says the time to the open in hours, and in minutes inside the last hour', () => {
    expect(formatHoursToOpen(6.4)).toBe('in 6 h')
    expect(formatHoursToOpen(0.42)).toBe('in 25 min')
    expect(formatHoursToOpen(0.001)).toBe('in 1 min')
  })

  it('names the past opens that the range is from', () => {
    expect(rangeBasis({ opens: 63, bucket: '2 to 8 h' })).toBe('Range from 63 past opens, 2 to 8 h before the open')
    expect(rangeBasis({ opens: 1, bucket: 'up to 2 h' })).toBe('Range from 1 past open, up to 2 h before the open')
  })

  it('reads the track record of the stock, else of all stocks, else says that nothing is graded', () => {
    const own = { n: 5, hitRate: 0.8, meanAbsErrorPct: 0.94, inRangeRate: 0.8 }
    const all = { n: 40, hitRate: 0.7, meanAbsErrorPct: 1.2, inRangeRate: 0.75 }
    expect(trackRecordLine(own, all)).toBe(
      'Track record: 5 graded opens, direction right 80%, off by 0.9 points on average',
    )
    expect(trackRecordLine(none, all)).toBe(
      'Track record, all stocks: 40 graded opens, direction right 70%, off by 1.2 points on average',
    )
    expect(trackRecordLine(none, none)).toBe('Track record: no graded opens yet')
    expect(trackRecordLine({ ...none, n: 1, hitRate: 1, meanAbsErrorPct: 0.3 }, none)).toContain('1 graded open,')
  })
})
