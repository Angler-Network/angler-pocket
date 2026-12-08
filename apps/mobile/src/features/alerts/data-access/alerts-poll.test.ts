import type { AfterHoursItem, Alert } from '@angler-pocket/shared'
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

function setup(
  state: AlertsState,
  items: Alert[] | null,
  stories: AfterHoursItem[] | null = [],
  followed: string[] = [],
) {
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
    afterHours: {
      fetchFeed: () =>
        Promise.resolve(
          stories === null
            ? { ok: false as const, error: { kind: 'network' as const } }
            : { ok: true as const, data: { items: stories, asOf: NOW.toISOString() } },
        ),
      loadFollowed: () => Promise.resolve(followed),
      loadHeldMints: () => Promise.resolve(new Set<string>()),
      present: (item) => {
        shown.push(item.id)
        return Promise.resolve()
      },
    },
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

  it('changes nothing when every request fails, so the next poll covers the gap', async () => {
    const run = setup(enabled, null, null)
    expect(await runAlertsPoll(run.deps)).toBe('failed')
    expect(run.shown).toEqual([])
    expect(run.saved).toEqual([])
  })

  describe('After Hours alerts', () => {
    const story = (id: string, publishedAt: string, ticker = 'NVDA'): AfterHoursItem => ({
      id,
      title: id,
      summary: null,
      url: null,
      source: null,
      publishedAt,
      ticker,
      company: ticker,
      closedAtPublish: true,
      market: {
        exchange: 'XNAS',
        isOpen: false,
        lastCloseAt: '2026-12-04T21:00:00.000Z',
        nextOpenAt: '2026-12-07T14:30:00.000Z',
      },
      token: {
        mint: MINT,
        symbol: `${ticker}x`,
        name: ticker,
        issuer: 'x',
        logoUrl: null,
        priceUsd: null,
        liquidityUsd: null,
      },
      closeBeforePublishAt: '2026-12-04T21:00:00.000Z',
      moveSinceClosePct: 1,
      moveSincePublishPct: null,
    })

    it('shows the news of a followed stock that came out while the market was closed', async () => {
      const run = setup(enabled, [], [story('s1', '2026-12-08T11:30:00.000Z')], ['NVDA'])
      expect(await runAlertsPoll(run.deps)).toBe('done')
      expect(run.shown).toEqual(['s1'])
      expect(run.saved[0]?.alertedIds).toEqual(['s1'])
    })

    it('shares the cap with the token alerts, newest first, and counts the rest in one summary', async () => {
      const run = setup(
        enabled,
        [alert('t1')],
        [story('s1', '2026-12-08T11:30:00.000Z'), story('s2', '2026-12-08T11:45:00.000Z')],
        ['NVDA'],
      )
      await runAlertsPoll(run.deps)
      // alert() is published at 11:00, the stories later: the two newest are shown, oldest of them first.
      expect(run.shown).toEqual(['s1', 's2'])
      expect(run.summaries).toEqual([1])
    })

    it('shows a story once when it is both a token alert and an After Hours alert', async () => {
      const run = setup(enabled, [alert('s1')], [story('s1', '2026-12-08T11:30:00.000Z')], ['NVDA'])
      await runAlertsPoll(run.deps)
      expect(run.shown).toEqual(['s1'])
    })

    it('does not move the last check when only one of the two answers, and still remembers what it showed', async () => {
      const run = setup(enabled, [alert('t1')], null)
      expect(await runAlertsPoll(run.deps)).toBe('failed')
      expect(run.shown).toEqual(['t1'])
      expect(run.saved[0]?.lastCheckedAt).toBe(enabled.lastCheckedAt)
      expect(run.saved[0]?.alertedIds).toEqual(['t1'])
    })
  })
})
