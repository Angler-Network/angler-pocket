import type { WalletActivity, WalletBuy } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { type ActivityState, initialActivityState } from './activity-state'
import { nextActivityState, pendingNotifications, requestSince, sinceFor } from './activity-plan'
import type { FollowedWallets } from './followed-wallets'

const A = '11111111111111111111111111111111'
const B = 'So11111111111111111111111111111111111111112'
const MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const FOLLOWED: FollowedWallets = [
  { wallet: A, followedAt: '2026-12-13T08:00:00.000Z' },
  { wallet: B, followedAt: '2026-12-13T08:00:00.000Z' },
]
const LOOKBACK = 90

const news = { id: '7', title: 'Headline', source: 'Wire', publishedAt: '2026-12-13T10:20:00.000Z' }
const buy = (over: Partial<WalletBuy> = {}): WalletBuy => ({
  wallet: A,
  signature: 'sig-a',
  at: '2026-12-13T10:00:00.000Z',
  mint: MINT,
  symbol: 'NVDAx',
  amountUsd: 1200,
  news: null,
  ...over,
})
const activity = (buys: WalletBuy[], unavailable: string[] = []): WalletActivity => ({
  buys,
  unavailable,
  asOf: '2026-12-13T10:30:00.000Z',
})
const pending = (a: WalletActivity, state: ActivityState = initialActivityState) =>
  pendingNotifications(a, FOLLOWED, state, null, LOOKBACK).map((entry) => entry.key)

describe('pendingNotifications', () => {
  it('tells about a new buy, and about its news when there is some', () => {
    expect(pending(activity([buy()]))).toEqual(['buy:sig-a'])
    expect(pending(activity([buy({ news })]))).toEqual(['news:sig-a:7', 'buy:sig-a'])
  })

  it('does not repeat a buy that the user knows, and brings only the news that came after it', () => {
    const state: ActivityState = { ...initialActivityState, notified: ['buy:sig-a'] }
    expect(pending(activity([buy()]), state)).toEqual([])
    expect(pending(activity([buy({ news })]), state)).toEqual(['news:sig-a:7'])
    expect(pending(activity([buy({ news })]), { ...state, notified: ['news:sig-a:7', 'buy:sig-a'] })).toEqual([])
  })

  it('leaves out a buy from before the follow, before alerts were on, and from a wallet that is not followed', () => {
    expect(pending(activity([buy({ at: '2026-12-13T07:59:00.000Z' })]))).toEqual([])
    expect(pending(activity([buy({ wallet: MINT })]))).toEqual([])
    const late = pendingNotifications(
      activity([buy()]),
      FOLLOWED,
      initialActivityState,
      '2026-12-13T10:01:00.000Z',
      LOOKBACK,
    )
    expect(late).toEqual([])
  })
})

describe('since', () => {
  const state: ActivityState = { sinceByWallet: { [A]: '2026-12-13T10:00:00.000Z' }, notified: [] }

  it('reaches back by the lookback, but never before the follow', () => {
    expect(sinceFor(FOLLOWED[0]!, state, null, LOOKBACK).toISOString()).toBe('2026-12-13T08:30:00.000Z')
    expect(sinceFor(FOLLOWED[0]!, state, null, 300).toISOString()).toBe('2026-12-13T08:00:00.000Z')
    expect(sinceFor(FOLLOWED[1]!, state, null, LOOKBACK).toISOString()).toBe('2026-12-13T08:00:00.000Z')
  })

  it('asks from the earliest wallet', () => {
    expect(requestSince(FOLLOWED, state, null, LOOKBACK).toISOString()).toBe('2026-12-13T08:00:00.000Z')
  })
})

describe('nextActivityState', () => {
  const state: ActivityState = { sinceByWallet: { [A]: '2026-12-13T09:00:00.000Z' }, notified: ['old'] }

  it('moves the read of the wallets that answered and keeps that of a wallet that could not be read', () => {
    const next = nextActivityState(state, FOLLOWED, activity([], [A]), ['buy:sig-a'], 10)
    expect(next.sinceByWallet).toEqual({ [A]: '2026-12-13T09:00:00.000Z', [B]: '2026-12-13T10:30:00.000Z' })
    expect(next.notified).toEqual(['buy:sig-a', 'old'])
  })

  it('forgets wallets that are no longer followed and cuts the remembered keys', () => {
    const next = nextActivityState(state, [FOLLOWED[1]!], activity([]), ['a', 'b'], 2)
    expect(Object.keys(next.sinceByWallet)).toEqual([B])
    expect(next.notified).toEqual(['a', 'b'])
  })
})
