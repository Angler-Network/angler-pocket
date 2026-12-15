import type { AfterHoursItem, Alert } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { type AlertsPollDeps, runAlertsPoll } from './alerts-poll'
import type { AlertRules } from '../../util/alert-rules'
import type { AlertsState } from '../stores/alerts-state'

const WALLET = '11111111111111111111111111111111'
const MINT = 'So11111111111111111111111111111111111111112'
const NOW = new Date('2026-12-08T12:00:00.000Z')

// Small limits, so that a test reaches the cap with a few alerts.
vi.mock('../../../../config', () => ({ alerts: { overlapMinutes: 30, rememberedIds: 4, maxPerPoll: 2 } }))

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
  heldMints: () => Promise<ReadonlySet<string>> = () => Promise.resolve(new Set<string>()),
  nights: string[] = [],
  rules: AlertRules = {},
) {
  const saved: AlertsState[] = []
  const shown: string[] = []
  const summaries: number[] = []
  const heldFlags: boolean[] = []
  const reasons: (string | null)[] = []
  const reads: Parameters<AlertsPollDeps['afterHours']['present']>[3][] = []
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
    afterHours: {
      fetchFeed: () =>
        Promise.resolve(
          stories === null
            ? { ok: false as const, error: { kind: 'network' as const } }
            : { ok: true as const, data: { items: stories, unreliable: [], asOf: NOW.toISOString() } },
        ),
      loadFollowed: () => Promise.resolve(followed),
      loadRules: () => Promise.resolve(rules),
      loadHeldMints: heldMints,
      loadNightTickers: () => Promise.resolve(new Set(nights)),
      present: (item, held, reason, read) => {
        reads.push(read)
        shown.push(item.id)
        heldFlags.push(held)
        reasons.push(reason)
        return Promise.resolve()
      },
    },
  }
  return { deps, fetchAlerts, heldFlags, reads, reasons, saved, shown, summaries }
}

const enabled: AlertsState = {
  enabled: true,
  wallet: WALLET,
  enabledAt: '2026-12-08T09:00:00.000Z',
  lastCheckedAt: '2026-12-08T11:00:00.000Z',
  alertedIds: [],
}

describe('runAlertsPoll', () => {
  it('does nothing while alerts are off', async () => {
    const off = setup({ ...enabled, enabled: false }, [])
    expect(await runAlertsPoll(off.deps)).toBe('skipped')
    expect(off.fetchAlerts).not.toHaveBeenCalled()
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
        lastOpenAt: '2026-12-04T14:30:00.000Z',
        nextOpenAt: '2026-12-07T14:30:00.000Z',
        nextCloseAt: '2026-12-07T21:00:00.000Z',
      },
      token: {
        mint: MINT,
        symbol: `${ticker}x`,
        name: ticker,
        issuer: 'x',
        logoUrl: null,
        priceUsd: null,
        rawPriceUsd: null,
        multiplier: 1,
        multiplierSource: 'none',
        liquidityUsd: null,
      },
      closeBeforePublishAt: '2026-12-04T21:00:00.000Z',
      priceAtLastCloseUsd: 100,
      moveSinceLastClosePct: 1,
      moveSinceClosePct: 1,
      moveSincePublishPct: null,
      moveToOpenPct: null,
      moveSessionPct: null,
      thinLiquidity: false,
    })
    const fresh = story('s1', '2026-12-08T11:30:00.000Z')

    it('alerts for a followed stock, also with no wallet, and then asks nothing about tokens', async () => {
      const withWallet = setup(enabled, [], [fresh], ['NVDA'])
      expect(await runAlertsPoll(withWallet.deps)).toBe('done')
      expect(withWallet.shown).toEqual(['s1'])

      const noWallet = setup({ ...enabled, wallet: null }, [], [fresh], ['NVDA'])
      expect(await runAlertsPoll(noWallet.deps)).toBe('done')
      expect(noWallet.shown).toEqual(['s1'])
      expect(noWallet.fetchAlerts).not.toHaveBeenCalled()
    })

    it('gives each alert the feed it was made from, for the snapshot of the alert', async () => {
      const run = setup(enabled, [], [fresh], ['NVDA'])
      expect(await runAlertsPoll(run.deps)).toBe('done')
      expect(run.reads).toEqual([{ asOf: NOW.toISOString(), items: [fresh] }])
    })

    it('leaves the story of a company with an earnings night to that notification, and remembers it', async () => {
      const run = setup(enabled, [alert('s1')], [fresh], ['NVDA'], undefined, ['NVDA'])
      expect(await runAlertsPoll(run.deps)).toBe('done')
      expect(run.shown).toEqual([])
      expect(run.saved[0]?.alertedIds).toEqual(['s1'])
    })

    it('holds back a story below the rule of its stock, without remembering it, and says why when it fires', async () => {
      const rules = { NVDA: { minMovePct: 2, minLiquidityUsd: null } }
      const small = setup(enabled, [], [fresh], ['NVDA'], undefined, [], rules)
      expect(await runAlertsPoll(small.deps)).toBe('done')
      expect(small.shown).toEqual([])
      expect(small.saved[0]?.alertedIds).toEqual([])

      const big = setup(enabled, [], [{ ...fresh, moveSinceLastClosePct: 3.1 }], ['NVDA'], undefined, [], rules)
      await runAlertsPoll(big.deps)
      expect(big.shown).toEqual(['s1'])
      expect(big.reasons).toEqual(['Moved +3.10%, your threshold 2%'])

      const noRule = setup(enabled, [], [fresh], ['NVDA'])
      await runAlertsPoll(noRule.deps)
      expect(noRule.reasons).toEqual([null])
    })

    it('offers Sell only for a stock whose token the wallet holds', async () => {
      const held = setup(enabled, [], [fresh], ['NVDA'], () => Promise.resolve(new Set([MINT])))
      await runAlertsPoll(held.deps)
      expect(held.heldFlags).toEqual([true])

      const notHeld = setup(enabled, [], [fresh], ['NVDA'])
      await runAlertsPoll(notHeld.deps)
      expect(notHeld.heldFlags).toEqual([false])
    })

    it('still alerts for the followed stocks when the held tokens cannot be read, and moves the last check', async () => {
      const run = setup(enabled, [], [fresh], ['NVDA'], () => Promise.reject(new Error('no snapshot')))
      expect(await runAlertsPoll(run.deps)).toBe('done')
      expect(run.shown).toEqual(['s1'])
      expect(run.saved[0]?.lastCheckedAt).toBe(NOW.toISOString())
    })

    it('shares the cap with the token alerts, and shows a story that is both only once', async () => {
      const both = setup(enabled, [alert('s1')], [fresh], ['NVDA'])
      await runAlertsPoll(both.deps)
      expect(both.shown).toEqual(['s1'])

      const crowded = setup(enabled, [alert('t1')], [fresh, story('s2', '2026-12-08T11:45:00.000Z')], ['NVDA'])
      await runAlertsPoll(crowded.deps)
      expect(crowded.shown).toEqual(['s1', 's2'])
      expect(crowded.summaries).toEqual([1])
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
