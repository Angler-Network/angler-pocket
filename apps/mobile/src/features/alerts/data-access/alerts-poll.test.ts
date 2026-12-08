import type { Alert } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { type AlertsPollDeps, runAlertsPoll } from './alerts-poll'
import type { AlertsState } from './alerts-state'

const WALLET = '11111111111111111111111111111111'
const MINT = 'So11111111111111111111111111111111111111112'
const NOW = new Date('2026-12-08T12:00:00.000Z')
const LIMITS = { overlapMinutes: 30, rememberedIds: 4, maxPerPoll: 2 }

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
  const summaries: number[] = []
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
    presentSummary: (count) => {
      summaries.push(count)
      return Promise.resolve()
    },
    limits: LIMITS,
  }
  return { deps, fetchAlerts, saved, shown, summaries }
}

const enabled: AlertsState = {
  enabled: true,
  wallet: WALLET,
  enabledAt: '2026-12-08T09:00:00.000Z',
  lastCheckedAt: '2026-12-08T11:00:00.000Z',
  alertedIds: [],
}

describe('runAlertsPoll', () => {
  it('does nothing while alerts are off or no wallet is saved', async () => {
    const off = setup({ ...enabled, enabled: false }, [])
    expect(await runAlertsPoll(off.deps)).toBe('skipped')
    const noWallet = setup({ ...enabled, wallet: null }, [])
    expect(await runAlertsPoll(noWallet.deps)).toBe('skipped')
    expect(off.fetchAlerts).not.toHaveBeenCalled()
    expect(noWallet.fetchAlerts).not.toHaveBeenCalled()
  })

  it('asks from the overlap window before the last check, shows the oldest first and moves the last check', async () => {
    const run = setup(enabled, [alert('new'), alert('old')])
    expect(await runAlertsPoll(run.deps)).toBe('done')
    expect(run.fetchAlerts).toHaveBeenCalledWith(WALLET, new Date('2026-12-08T10:30:00.000Z'))
    expect(run.shown).toEqual(['old', 'new'])
    expect(run.saved[0]?.lastCheckedAt).toBe(NOW.toISOString())
  })

  it('never asks from before the user turned alerts on', async () => {
    const run = setup({ ...enabled, enabledAt: '2026-12-08T10:50:00.000Z' }, [])
    await runAlertsPoll(run.deps)
    expect(run.fetchAlerts).toHaveBeenCalledWith(WALLET, new Date('2026-12-08T10:50:00.000Z'))
  })

  it('skips an id that already alerted, so the overlap does not repeat a notification', async () => {
    const run = setup({ ...enabled, alertedIds: ['seen'] }, [alert('new'), alert('seen')])
    await runAlertsPoll(run.deps)
    expect(run.shown).toEqual(['new'])
    expect(run.saved[0]?.alertedIds).toEqual(['new', 'seen'])
  })

  it('remembers only the newest ids', async () => {
    const run = setup({ ...enabled, alertedIds: ['a', 'b', 'c'] }, [alert('x'), alert('y')])
    await runAlertsPoll(run.deps)
    expect(run.saved[0]?.alertedIds).toEqual(['x', 'y', 'a', 'b'])
  })

  it('shows the newest items up to the cap and one summary for the rest', async () => {
    const run = setup(enabled, [alert('n3'), alert('n2'), alert('n1'), alert('n0')])
    await runAlertsPoll(run.deps)
    expect(run.shown).toEqual(['n2', 'n3'])
    expect(run.summaries).toEqual([2])
    expect(run.saved[0]?.alertedIds).toEqual(['n3', 'n2', 'n1', 'n0'])
  })

  it('shows no summary when everything fits', async () => {
    const run = setup(enabled, [alert('a'), alert('b')])
    await runAlertsPoll(run.deps)
    expect(run.summaries).toEqual([])
  })

  it('changes nothing when the request fails, so the next poll covers the gap', async () => {
    const run = setup(enabled, null)
    expect(await runAlertsPoll(run.deps)).toBe('failed')
    expect(run.shown).toEqual([])
    expect(run.saved).toEqual([])
  })
})
