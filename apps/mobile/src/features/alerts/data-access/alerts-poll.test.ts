import type { Alert } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { type AlertsPollDeps, runAlertsPoll } from './alerts-poll'
import type { AlertsState } from './alerts-state'

const WALLET = '11111111111111111111111111111111'
const MINT = 'So11111111111111111111111111111111111111112'
const NOW = new Date('2026-12-08T12:00:00.000Z')

const alert = (id: string): Alert => ({
  id,
  mint: MINT,
  symbol: 'SOL',
  title: id,
  url: null,
  publishedAt: '2026-12-08T11:00:00.000Z',
  changePct: 1,
})

function setup(state: AlertsState, items: Alert[] | null) {
  const saved: AlertsState[] = []
  const shown: string[] = []
  const fetchAlerts = vi.fn<AlertsPollDeps['fetchAlerts']>(() =>
    Promise.resolve(items === null ? { ok: false, error: { kind: 'network' } } : { ok: true, data: { items } }),
  )
  const deps: AlertsPollDeps = {
    now: () => NOW,
    load: () => Promise.resolve(state),
    save: (next) => {
      saved.push(next)
      return Promise.resolve()
    },
    fetchAlerts,
    present: (item) => {
      shown.push(item.id)
      return Promise.resolve()
    },
  }
  return { deps, fetchAlerts, saved, shown }
}

const enabled: AlertsState = { enabled: true, wallet: WALLET, lastCheckedAt: '2026-12-08T10:00:00.000Z' }

describe('runAlertsPoll', () => {
  it('does nothing while alerts are off or no wallet is saved', async () => {
    const off = setup({ ...enabled, enabled: false }, [])
    expect(await runAlertsPoll(off.deps)).toBe('skipped')
    const noWallet = setup({ ...enabled, wallet: null }, [])
    expect(await runAlertsPoll(noWallet.deps)).toBe('skipped')
    expect(off.fetchAlerts).not.toHaveBeenCalled()
    expect(noWallet.fetchAlerts).not.toHaveBeenCalled()
  })

  it('asks since the last check, shows the oldest first and moves the last check to the start of the request', async () => {
    const run = setup(enabled, [alert('new'), alert('old')])
    expect(await runAlertsPoll(run.deps)).toBe('done')
    expect(run.fetchAlerts).toHaveBeenCalledWith(WALLET, new Date(enabled.lastCheckedAt ?? ''))
    expect(run.shown).toEqual(['old', 'new'])
    expect(run.saved).toEqual([{ ...enabled, lastCheckedAt: NOW.toISOString() }])
  })

  it('starts from now when nothing was checked yet, so old news does not flood the phone', async () => {
    const run = setup({ ...enabled, lastCheckedAt: null }, [])
    await runAlertsPoll(run.deps)
    expect(run.fetchAlerts).toHaveBeenCalledWith(WALLET, NOW)
  })

  it('keeps the last check when the request fails, so the next poll covers the gap', async () => {
    const run = setup(enabled, null)
    expect(await runAlertsPoll(run.deps)).toBe('failed')
    expect(run.shown).toEqual([])
    expect(run.saved).toEqual([])
  })
})
