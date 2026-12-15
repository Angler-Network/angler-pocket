import type { NextOpen } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import type { AfterHoursRow } from '../util/after-hours-row'
import type { WidgetSnapshot } from '../util/widget-model'
import { withNextOpen } from './widget-next-open'

const market = {
  exchange: 'XNYS',
  isOpen: false,
  lastCloseAt: '2026-12-11T21:00:00.000Z',
  nextOpenAt: '2026-12-14T14:30:00.000Z',
}
const row = (ticker: string, isOpen = false): AfterHoursRow => ({
  id: null,
  ticker,
  moveSinceLastClosePct: 1,
  moveSessionPct: null,
  priceUsd: 100,
  followed: true,
  nextOpenGapPct: null,
  closeAt: market.lastCloseAt,
  market: { ...market, isOpen },
})
const snapshot = (afterHours: AfterHoursRow[]): WidgetSnapshot => ({
  wallet: null,
  sample: false,
  savedAt: '2026-12-12T10:00:00.000Z',
  followed: [],
  demo: false,
  asOf: null,
  portfolio: null,
  heldMints: [],
  afterHours,
})
const answer = (gapPct: number | null) =>
  ({ ok: true, data: { estimate: gapPct === null ? null : { gapPct } } as NextOpen }) as const

describe('withNextOpen', () => {
  it('puts the estimate on the rows of a closed exchange, and none on the rest', async () => {
    const get = vi.fn((ticker: string) =>
      Promise.resolve(
        ticker === 'NVDA'
          ? answer(1.8)
          : ticker === 'AMD'
            ? answer(null)
            : { ok: false as const, error: { kind: 'network' as const } },
      ),
    )
    const next = await withNextOpen(snapshot([row('NVDA'), row('AMD'), row('TSLA'), row('AAPL', true)]), get)
    expect(next.afterHours.map((r) => r.nextOpenGapPct)).toEqual([1.8, null, null, null])
    expect(get).not.toHaveBeenCalledWith('AAPL')
  })

  it('shows no estimate when the read throws', async () => {
    const next = await withNextOpen(snapshot([row('NVDA')]), () => Promise.reject(new Error('offline')))
    expect(next.afterHours[0]?.nextOpenGapPct).toBeNull()
  })
})
