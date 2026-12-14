import type { WalletActivity, WalletBuy } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { type ActivityState, initialActivityState } from '../util/activity-state'
import { type SmartWalletsPollDeps, runSmartWalletsPoll } from './smart-wallets-poll'

const A = '11111111111111111111111111111111'
const B = 'So11111111111111111111111111111111111111112'
const MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const FOLLOWED = [
  { wallet: A, followedAt: '2026-12-13T08:00:00.000Z' },
  { wallet: B, followedAt: '2026-12-13T08:00:00.000Z' },
]

const buy = (signature: string, minute: number, over: Partial<WalletBuy> = {}): WalletBuy => ({
  wallet: A,
  signature,
  at: `2026-12-13T10:${String(minute).padStart(2, '0')}:00.000Z`,
  mint: MINT,
  symbol: 'NVDAx',
  amountUsd: 100,
  news: null,
  ...over,
})

function setup(activity: WalletActivity | null, state: ActivityState = initialActivityState) {
  const told: string[] = []
  const summaries: number[] = []
  const saved: ActivityState[] = []
  const fetchActivity = vi.fn<SmartWalletsPollDeps['fetchActivity']>(() =>
    Promise.resolve(activity === null ? { ok: false, error: { kind: 'network' } } : { ok: true, data: activity }),
  )
  const deps: SmartWalletsPollDeps = {
    loadAlerts: () => Promise.resolve({ enabled: true, wallet: A, enabledAt: '2026-12-13T08:00:00.000Z' }),
    loadSignedInWallet: () => Promise.resolve(A),
    notificationsAllowed: () => Promise.resolve(true),
    loadFollowed: () => Promise.resolve(FOLLOWED),
    fetchActivity,
    loadState: () => Promise.resolve(state),
    saveState: (next) => {
      saved.push(next)
      return Promise.resolve()
    },
    presentBuy: (entry) => {
      told.push(`buy:${entry.signature}`)
      return Promise.resolve()
    },
    presentNews: (entry) => {
      told.push(`news:${entry.signature}`)
      return Promise.resolve()
    },
    presentSummary: (count) => {
      summaries.push(count)
      return Promise.resolve()
    },
    limits: { lookbackMinutes: 90, rememberedKeys: 50, maxPerPoll: 2 },
  }
  return { deps, fetchActivity, saved, summaries, told }
}

const answer = (buys: WalletBuy[], unavailable: string[] = []): WalletActivity => ({
  buys,
  unavailable,
  asOf: '2026-12-13T10:30:00.000Z',
})

describe('runSmartWalletsPoll', () => {
  it('tells about new buys, oldest first, and remembers them so the next poll is quiet', async () => {
    const first = setup(answer([buy('s1', 5), buy('s2', 10)]))
    expect(await runSmartWalletsPoll(first.deps)).toBe('done')
    expect(first.told).toEqual(['buy:s1', 'buy:s2'])

    const second = setup(answer([buy('s1', 5), buy('s2', 10)]), first.saved[0])
    await runSmartWalletsPoll(second.deps)
    expect(second.told).toEqual([])
  })

  it('shows the newest few, and one summary for the rest', async () => {
    const run = setup(answer([buy('s1', 5), buy('s2', 10), buy('s3', 15)]))
    await runSmartWalletsPoll(run.deps)
    expect(run.told).toEqual(['buy:s2', 'buy:s3'])
    expect(run.summaries).toEqual([1])
  })

  it('links news that came after a buy that the user already knows', async () => {
    const news = { id: '9', title: 'Headline', source: 'Wire', publishedAt: '2026-12-13T10:25:00.000Z' }
    const state: ActivityState = { sinceByWallet: {}, notified: ['buy:s1'] }
    const run = setup(answer([buy('s1', 5, { news })]), state)
    await runSmartWalletsPoll(run.deps)
    expect(run.told).toEqual(['news:s1'])
  })

  it('keeps the last read of a wallet that could not be read, and changes nothing when the read fails', async () => {
    const kept = setup(answer([], [B]))
    await runSmartWalletsPoll(kept.deps)
    expect(kept.saved[0]?.sinceByWallet).toEqual({ [A]: '2026-12-13T10:30:00.000Z' })

    const failed = setup(null)
    expect(await runSmartWalletsPoll(failed.deps)).toBe('failed')
    expect(failed.saved).toEqual([])
    expect(failed.told).toEqual([])
  })

  it('does nothing when alerts are off, the wallet did not sign in, or nothing is followed', async () => {
    const off = setup(answer([buy('s1', 5)]))
    off.deps.loadAlerts = () => Promise.resolve({ enabled: false, wallet: A, enabledAt: null })
    expect(await runSmartWalletsPoll(off.deps)).toBe('skipped')

    const unsigned = setup(answer([buy('s1', 5)]))
    unsigned.deps.loadSignedInWallet = () => Promise.resolve(null)
    expect(await runSmartWalletsPoll(unsigned.deps)).toBe('skipped')

    const none = setup(answer([buy('s1', 5)]))
    none.deps.loadFollowed = () => Promise.resolve([])
    expect(await runSmartWalletsPoll(none.deps)).toBe('skipped')
    expect(none.fetchActivity).not.toHaveBeenCalled()
    expect(off.told).toEqual([])
  })
})
