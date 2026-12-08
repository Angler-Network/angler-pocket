import { describe, expect, it, vi } from 'vitest'

import { refreshWidgetSnapshot, type WidgetRefreshDeps } from './widget-refresh'
import type { WidgetSnapshot } from '../util/widget-model'

const WALLET = '11111111111111111111111111111111'
const saved: WidgetSnapshot = {
  wallet: WALLET,
  savedAt: '2026-12-08T10:00:00.000Z',
  demo: false,
  asOf: null,
  portfolio: { totalValueUsd: 50, change24hUsd: 1, change24hPct: 2, priced: true, topMover: null },
  heldMints: [],
  afterHours: [],
}

function deps(overrides: Partial<WidgetRefreshDeps> = {}, state: WidgetSnapshot | null = saved) {
  const save = vi.fn<WidgetRefreshDeps['save']>(() => Promise.resolve())
  const all: WidgetRefreshDeps = {
    now: () => new Date('2026-12-08T12:00:00.000Z'),
    load: () => Promise.resolve(state),
    save,
    getPortfolio: () =>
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
    getAfterHours: () => Promise.resolve({ ok: false, error: { kind: 'network' } }),
    getHealth: () => Promise.resolve({ ok: true, data: { status: 'ok', demo: true } }),
    loadFollowed: () => Promise.resolve(['NVDA']),
    afterHoursRows: 3,
    ...overrides,
  }
  return { all, save }
}

describe('refreshWidgetSnapshot', () => {
  it('does nothing until the app has saved a wallet', async () => {
    const { all, save } = deps({}, null)
    expect(await refreshWidgetSnapshot(all)).toBeNull()
    expect(save).not.toHaveBeenCalled()
  })

  it('saves what loaded and keeps what did not', async () => {
    const { all, save } = deps()
    const next = await refreshWidgetSnapshot(all)
    expect(next?.portfolio?.totalValueUsd).toBe(99)
    expect(next?.demo).toBe(true)
    expect(next?.savedAt).toBe('2026-12-08T12:00:00.000Z')
    expect(save).toHaveBeenCalledWith(next)
  })

  it('keeps the whole saved snapshot when every request fails', async () => {
    const down = () => Promise.reject(new Error('offline'))
    const { all } = deps({ getPortfolio: down, getAfterHours: down, getHealth: down, loadFollowed: down })
    const next = await refreshWidgetSnapshot(all)
    expect(next?.portfolio).toEqual(saved.portfolio)
    expect(next?.demo).toBe(false)
  })
})
