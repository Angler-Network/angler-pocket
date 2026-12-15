import type { Board, GapTrackRecord } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import type { GapModel } from '../gap/model'
import { createNextOpenService } from './next-open'

const config = { gradeWindowHours: 24 } as Parameters<typeof createNextOpenService>[0]
const MINT = 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh'
const record: GapTrackRecord = { n: 4, hitRate: 0.75, meanAbsErrorPct: 0.8, inRangeRate: 0.75 }
const none: GapTrackRecord = { n: 0, hitRate: null, meanAbsErrorPct: null, inRangeRate: null }

const model = {
  version: 'v1',
  settings: { bucketEdgesHours: [2, 8] },
  buckets: [
    {
      hasEstimate: true,
      line: { intercept: 0, slope: 0.5 },
      residualLowPct: -1,
      residualHighPct: 1,
      testSamples: 300,
      testSessions: 63,
    },
    { hasEstimate: false, line: null, residualLowPct: null, residualHighPct: null, testSamples: 10, testSessions: 2 },
    {
      hasEstimate: true,
      line: { intercept: 0.1, slope: 0.5 },
      residualLowPct: -1.2,
      residualHighPct: 1.6,
      testSamples: 250,
      testSessions: 12,
    },
  ],
  stockScales: {},
} as unknown as GapModel

function board(over: { isOpen?: boolean; deepPool?: boolean; asOf?: string; priceUsd?: number | null } = {}): Board {
  return {
    asOf: over.asOf ?? '2026-12-14T04:30:00.000Z',
    deepPoolUsd: 250_000,
    market: {
      exchange: 'XNYS',
      isOpen: over.isOpen ?? false,
      lastCloseAt: '2026-12-11T21:00:00.000Z',
      lastOpenAt: '2026-12-11T14:30:00.000Z',
      nextOpenAt: '2026-12-14T14:30:00.000Z',
      nextCloseAt: '2026-12-14T21:00:00.000Z',
    },
    items: [
      {
        ticker: 'NVDA',
        priceAtLastCloseUsd: 100,
        deepPool: over.deepPool ?? true,
        token: { mint: MINT, priceUsd: over.priceUsd === undefined ? 103 : over.priceUsd },
      },
    ],
  } as unknown as Board
}

function service(b: Board, opts: { model?: GapModel | null | undefined; bell?: number | null } = {}) {
  const bellCandle = vi.fn(() =>
    Promise.resolve(
      opts.bell === null || opts.bell === undefined
        ? []
        : [
            {
              time: Date.parse('2026-12-11T14:30:00Z') / 1000,
              open: opts.bell,
              high: opts.bell,
              low: opts.bell,
              close: opts.bell,
              volume: 0,
            },
          ],
    ),
  )
  const next = createNextOpenService(config, {
    board: () => Promise.resolve(b),
    bellCandle,
    model: opts.model === undefined ? model : opts.model,
    trackRecords: { ticker: (t) => Promise.resolve(t === 'NVDA' ? record : none), all: () => Promise.resolve(record) },
  })
  return { next, bellCandle }
}

describe('next open', () => {
  it('estimates from the price now, the price at the close and the hours to the open', async () => {
    // 3% above the close, 10 hours before the open: the last bucket, 0.1 + 0.5 x 3 = 1.6.
    const { next } = service(board())
    const answer = await next('nvda')
    expect(answer).toMatchObject({
      ticker: 'NVDA',
      status: 'estimate',
      estimate: { n: 250, opens: 12, bucket: '8 h and more' },
      inputs: { priceAtLastCloseUsd: 100, priceNowUsd: 103, hoursToOpen: 10, modelVersion: 'v1' },
      trackRecord: { ticker: record, all: record },
    })
    expect(answer?.estimate?.gapPct).toBeCloseTo(1.6, 12)
    expect(answer?.estimate?.lowPct).toBeCloseTo(0.4, 12)
    expect(answer?.estimate?.highPct).toBeCloseTo(3.2, 12)
  })

  it('gives no estimate, and the reason, while the exchange is open, for a shallow pool, for few samples and for no model', async () => {
    const status = async (b: Board, model?: GapModel | null) => (await service(b, { model }).next('NVDA'))?.status
    expect(await status(board({ isOpen: true }))).toBe('market-open')
    expect(await status(board({ deepPool: false }))).toBe('shallow-pool')
    expect(await status(board({ asOf: '2026-12-14T11:30:00.000Z' }))).toBe('not-enough-data')
    expect(await status(board({ priceUsd: null }))).toBe('not-enough-data')
    expect(await status(board(), null)).toBe('no-model')
    expect((await service(board(), { model: null }).next('NVDA'))?.estimate).toBeNull()
  })

  it('is null for a stock that is not on the board', async () => {
    expect(await service(board()).next('AMD')).toBeNull()
  })

  it('carries the price at the latest bell for the grade, only within the grade window', async () => {
    const recent = await service(board({ asOf: '2026-12-12T09:00:00.000Z' }), { bell: 130.7 }).next('NVDA')
    expect(recent?.lastOpen).toEqual({ at: '2026-12-11T14:30:00.000Z', priceUsd: 130.7 })
    const old = service(board(), { bell: 130.7 })
    expect((await old.next('NVDA'))?.lastOpen.priceUsd).toBeNull()
    expect(old.bellCandle).not.toHaveBeenCalled()
  })
})
