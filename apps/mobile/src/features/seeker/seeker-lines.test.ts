import { describe, expect, it } from 'vitest'

import { seekerView, type SeekerCardState } from './seeker-lines'

const none: SeekerCardState = {
  identity: 'ready',
  balance: 'ready',
  domain: null,
  isSeekerVerified: false,
  skr: { amount: 0, valueUsd: null },
}

const texts = (state: SeekerCardState) => {
  const view = seekerView(state)
  return view.kind === 'items' ? view.lines.map((line) => line.text) : view.kind
}

describe('seekerView', () => {
  it('is one quiet "empty" row for a wallet with no Seeker items, with no "none" or "not found" text', () => {
    expect(seekerView(none)).toEqual({ kind: 'empty' })
  })

  it('lists only the items the wallet has: a wallet with SKR only shows the SKR line only', () => {
    expect(texts({ ...none, skr: { amount: 1234.5, valueUsd: 10.94 } })).toEqual(['SKR 1,235 · $10.94'])
    expect(texts({ ...none, skr: { amount: 25, valueUsd: null } })).toEqual(['SKR 25'])
  })

  it('shows the name, the badge and the SKR balance with its value', () => {
    expect(
      texts({
        identity: 'ready',
        balance: 'ready',
        domain: 'angler.skr',
        isSeekerVerified: true,
        skr: { amount: 1234.5, valueUsd: 10.94 },
      }),
    ).toEqual(['.skr name: angler.skr', 'Seeker verified', 'SKR 1,235 · $10.94'])
  })

  it('does not claim the wallet has none while it is still checking', () => {
    expect(seekerView({ ...none, identity: 'checking', balance: 'checking' })).toEqual({ kind: 'checking' })
    expect(seekerView({ ...none, balance: 'checking' })).toEqual({ kind: 'checking' })
  })

  it('says it could not check, and not "empty", when a lookup failed', () => {
    expect(seekerView({ ...none, identity: 'unknown' })).toEqual({ kind: 'unreadable' })
    expect(seekerView({ ...none, balance: 'unknown' })).toEqual({ kind: 'unreadable' })
  })

  it('keeps the items that were read when the other lookup failed', () => {
    expect(texts({ ...none, identity: 'unknown', skr: { amount: 25, valueUsd: null } })).toEqual(['SKR 25'])
  })
})
