import { describe, expect, it, vi } from 'vitest'

import type { WidgetSnapshot } from '../util/widget-model'
import { refreshWidgetSnapshot, type WidgetRefreshDeps } from './widget-refresh'

const WALLET = '11111111111111111111111111111111'
const saved: WidgetSnapshot = {
  wallet: WALLET,
  sample: false,
  savedAt: '2026-12-08T10:00:00.000Z',
  followed: ['NVDA'],
  demo: false,
  asOf: null,
  portfolio: {
    totalValueUsd: 50,
    updatedAt: '2026-12-08T09:59:00.000Z',
    change24hUsd: 1,
    change24hPct: 2,
    priced: true,
    topMover: null,
    holdings: [],
  },
  heldMints: [],
  afterHours: [],
}

function deps(overrides: Partial<WidgetRefreshDeps>, state: WidgetSnapshot | null = saved) {
  const getPortfolio = vi.fn<WidgetRefreshDeps['getPortfolio']>(() =>
    Promise.resolve({
      ok: true,
      data: {
        wallet: WALLET,
        totalValueUsd: 99,
        change24hUsd: 4,
        change24hPct: 4.2,
        holdings: [],
        updatedAt: '2026-12-08T11:59:00.000Z',
      },
    }),
  )
  const all: WidgetRefreshDeps = {
    now: () => new Date('2026-12-08T12:00:00.000Z'),
    load: () => Promise.resolve(state),
    save: () => Promise.resolve(),
    getPortfolio,
    getAfterHours: () => Promise.resolve({ ok: false, error: { kind: 'network' } }),
    getBoard: () => Promise.resolve({ ok: false, error: { kind: 'network' } }),
    getHealth: () => Promise.resolve({ ok: true, data: { status: 'ok', demo: true } }),
    getNextOpen: () => Promise.resolve({ ok: false, error: { kind: 'network' } }),
    loadFollowed: () => Promise.resolve(['AAPL']),
    afterHoursRows: 3,
    portfolioRows: 3,
    ...overrides,
  }
  return { all, getPortfolio }
}

describe('refreshWidgetSnapshot', () => {
  it('saves what loaded and keeps what did not, the unreadable followed list included', async () => {
    const { all } = deps({ loadFollowed: () => Promise.reject(new Error('storage')) })
    const next = await refreshWidgetSnapshot(all)
    expect(next.portfolio?.totalValueUsd).toBe(99)
    expect(next.demo).toBe(true)
    expect(next.followed).toEqual(['NVDA'])
  })

  it('keeps the sample flag of the saved wallet, so the widget still says so after its own refresh', async () => {
    const { all } = deps({}, { ...saved, sample: true })
    expect((await refreshWidgetSnapshot(all)).sample).toBe(true)
  })

  it('works with no wallet: the followed stocks load, and no portfolio is asked for', async () => {
    const { all, getPortfolio } = deps({}, null)
    const next = await refreshWidgetSnapshot(all)
    expect(getPortfolio).not.toHaveBeenCalled()
    expect(next).toMatchObject({ wallet: null, portfolio: null, followed: ['AAPL'] })
  })
})
