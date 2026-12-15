import { describe, expect, it, vi } from 'vitest'

import type { OhlcvCandle } from '@angler-pocket/shared'

import type { ScaledUiAmount } from '../../solana/scaled-ui'
import { address, fixedMultipliers } from '../../../test-support/helpers'
import { createMinuteCloses } from './minute-closes'

const MINT = address(1)
const POOL = address(2)
// 2026-12-14T00:44:27Z, the publication; the minute before it starts at 00:43:00Z.
const PUBLISHED = Date.parse('2026-12-14T00:44:27Z')
const MINUTE_BEFORE = Date.parse('2026-12-14T00:43:00Z') / 1000
const NOW = Date.parse('2026-12-14T04:32:47Z')
const LATEST_MINUTE = Date.parse('2026-12-14T04:31:00Z') / 1000

const candle = (time: number, close: number): OhlcvCandle => ({
  time,
  open: close,
  high: close,
  low: close,
  close,
  volume: 1,
})

function setup(options: { before?: OhlcvCandle[]; latest?: OhlcvCandle[]; scaled?: Record<string, ScaledUiAmount> }) {
  const poolOhlcv = vi.fn((query: { pool: string; limit: number; beforeTimestamp?: number }) =>
    Promise.resolve(query.beforeTimestamp === undefined ? (options.latest ?? []) : (options.before ?? [])),
  )
  const topPool = vi.fn(() => Promise.resolve<string | null>(POOL))
  const closes = createMinuteCloses({
    client: { poolOhlcv },
    multipliers: fixedMultipliers(options.scaled ?? {}),
    topPool,
    ttlMs: 60_000,
    now: () => NOW,
  })
  return { closes, poolOhlcv, topPool }
}

describe('minute closes', () => {
  it('asks for the minute before the publication and for the latest minutes, both from one pool', async () => {
    const { closes, poolOhlcv, topPool } = setup({
      before: [candle(MINUTE_BEFORE, 446.0212)],
      latest: [candle(LATEST_MINUTE, 442.8447)],
    })
    const found = await closes(MINT, new Date(PUBLISHED))
    expect(found?.before.close).toBe(446.0212)
    expect(found?.latest.close).toBe(442.8447)
    expect(topPool).toHaveBeenCalledTimes(1)
    const queries = poolOhlcv.mock.calls.map(([query]) => query)
    expect(queries.map((query) => query.pool)).toEqual([POOL, POOL])
    expect(queries.find((query) => query.beforeTimestamp !== undefined)).toMatchObject({
      unit: 'minute',
      aggregate: 1,
      limit: 1,
      beforeTimestamp: MINUTE_BEFORE,
    })
  })

  it('does not take a minute that is still open as the latest', async () => {
    const open = Math.floor(NOW / 1000 / 60) * 60
    const { closes } = setup({
      before: [candle(MINUTE_BEFORE, 10)],
      latest: [candle(open - 60, 11), candle(open, 12)],
    })
    expect((await closes(MINT, new Date(PUBLISHED)))?.latest.close).toBe(11)
  })

  it('takes the last trade before the minute when the minutes after it have none', async () => {
    const { closes } = setup({ before: [candle(MINUTE_BEFORE - 120, 10)], latest: [candle(LATEST_MINUTE, 11)] })
    expect((await closes(MINT, new Date(PUBLISHED)))?.before.time).toBe(MINUTE_BEFORE - 120)
  })

  it('has no answer when the pool has no candle before the minute, or none completed', async () => {
    const later = setup({ before: [candle(MINUTE_BEFORE + 60, 10)], latest: [candle(LATEST_MINUTE, 11)] })
    expect(await later.closes(MINT, new Date(PUBLISHED))).toBeNull()
    const none = setup({ before: [], latest: [candle(LATEST_MINUTE, 11)] })
    expect(await none.closes(MINT, new Date(PUBLISHED))).toBeNull()
    const open = Math.floor(NOW / 1000 / 60) * 60
    const nothing = setup({ before: [candle(MINUTE_BEFORE, 10)], latest: [candle(open, 12)] })
    expect(await nothing.closes(MINT, new Date(PUBLISHED))).toBeNull()
  })

  it('has no answer for a token without a pool', async () => {
    const { closes, poolOhlcv, topPool } = setup({})
    topPool.mockResolvedValueOnce(null)
    expect(await closes(MINT, new Date(PUBLISHED))).toBeNull()
    expect(poolOhlcv).not.toHaveBeenCalled()
  })

  it('divides each close once by the multiplier of its own minute, so a split between them is not a move', async () => {
    const split: ScaledUiAmount = {
      multiplier: '1',
      newMultiplier: '8',
      newMultiplierEffectiveTimestamp: Date.parse('2026-12-14T02:00:00Z') / 1000,
    }
    const { closes } = setup({
      before: [candle(MINUTE_BEFORE, 87)],
      latest: [candle(LATEST_MINUTE, 700)],
      scaled: { [MINT]: split },
    })
    const found = await closes(MINT, new Date(PUBLISHED))
    expect(found?.before.close).toBe(87)
    expect(found?.latest.close).toBe(87.5)
  })

  it('throws when the multiplier of the mint is unknown', async () => {
    const unknown = createMinuteCloses({
      client: { poolOhlcv: () => Promise.resolve([candle(MINUTE_BEFORE, 10)]) },
      multipliers: { read: () => Promise.resolve(new Map()) },
      topPool: () => Promise.resolve(POOL),
      ttlMs: 60_000,
      now: () => NOW,
    })
    await expect(unknown(MINT, new Date(PUBLISHED))).rejects.toThrow('multiplier')
  })

  it('keeps an answer for the same mint and minute', async () => {
    const { closes, poolOhlcv } = setup({ before: [candle(MINUTE_BEFORE, 10)], latest: [candle(LATEST_MINUTE, 11)] })
    await closes(MINT, new Date(PUBLISHED))
    await closes(MINT, new Date(PUBLISHED + 10_000))
    expect(poolOhlcv).toHaveBeenCalledTimes(2)
  })
})
