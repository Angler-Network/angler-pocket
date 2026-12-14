import { SMART_WALLETS_FOLLOW_MAX } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { parseActivityState } from './activity-state'
import { parseFollowedWallets, toggleWallet } from './followed-wallets'

const A = '11111111111111111111111111111111'
const NOW = new Date('2026-12-13T10:00:00.000Z')

describe('parseFollowedWallets', () => {
  it('reads a saved list', () => {
    const saved = [{ wallet: A, followedAt: NOW.toISOString() }]
    expect(parseFollowedWallets(JSON.stringify(saved))).toEqual(saved)
  })

  it.each([
    ['nothing saved', null],
    ['broken JSON', '{"wallet'],
    ['another shape', '["x"]'],
    ['a bad address', '[{"wallet":"x","followedAt":"2026-12-13T10:00:00.000Z"}]'],
  ])('falls back to none for %s', (_name, raw) => {
    expect(parseFollowedWallets(raw)).toEqual([])
  })
})

describe('parseActivityState', () => {
  it('falls back to the initial state for data that is not valid', () => {
    expect(parseActivityState('{"sinceByWallet":{"x":"y"},"notified":[]}')).toEqual({ sinceByWallet: {}, notified: [] })
    expect(parseActivityState('not json')).toEqual({ sinceByWallet: {}, notified: [] })
  })
})

describe('toggleWallet', () => {
  it('follows with the time of the follow, and unfollows', () => {
    const followed = toggleWallet([], A, NOW)
    expect(followed).toEqual({ kind: 'followed', list: [{ wallet: A, followedAt: NOW.toISOString() }] })
    expect(toggleWallet(followed.list, A, NOW)).toEqual({ kind: 'unfollowed', list: [] })
  })

  it('refuses one more than the most that the backend takes, and still lets one go', () => {
    const full = Array.from({ length: SMART_WALLETS_FOLLOW_MAX }, (_, index) => ({
      wallet: `w${index}`,
      followedAt: NOW.toISOString(),
    }))
    expect(toggleWallet(full, A, NOW)).toEqual({ kind: 'full', list: full })
    expect(toggleWallet(full, 'w0', NOW).kind).toBe('unfollowed')
  })
})
