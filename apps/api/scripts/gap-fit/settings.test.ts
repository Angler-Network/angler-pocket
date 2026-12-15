import { describe, expect, it } from 'vitest'

import { loadFitSettings } from './settings'

describe('loadFitSettings', () => {
  it('has defaults for every number that decides the fit', () => {
    expect(loadFitSettings({})).toEqual({
      bucketEdgesHours: [2, 8, 24, 48],
      minSamples: 200,
      testShare: 0.25,
      rangeLowPct: 10,
      maxAbsMovePct: 25,
      historyDays: 365,
      fitRequestGapMs: 150,
    })
  })

  it('reads them from the environment', () => {
    const env = { GAP_BUCKET_EDGES_HOURS: ' 1, 3 ,9', GAP_TEST_SHARE: '0.5', GAP_FIT_REQUEST_GAP_MS: '0' }
    expect(loadFitSettings(env)).toMatchObject({ bucketEdgesHours: [1, 3, 9], testShare: 0.5, fitRequestGapMs: 0 })
  })

  it('names the bad variables without echoing their values', () => {
    expect(() => loadFitSettings({ GAP_TEST_SHARE: '0.9', GAP_MIN_SAMPLES: '0' })).toThrow(
      /^invalid environment: GAP_MIN_SAMPLES, GAP_TEST_SHARE$/,
    )
    expect(() => loadFitSettings({ GAP_RANGE_LOW_PCT: '50' })).toThrow(/^invalid environment: GAP_RANGE_LOW_PCT$/)
  })
})
