import { describe, expect, it } from 'vitest'

import { seekerLines, type SeekerCardState } from './seeker-lines'

const none: SeekerCardState = {
  identity: 'ready',
  balance: 'ready',
  domain: null,
  isSeekerVerified: false,
  skr: { amount: 0, valueUsd: null },
}

const texts = (state: SeekerCardState) => seekerLines(state).map((line) => line.text)

describe('seekerLines', () => {
  it('says plainly that a wallet has none of the three', () => {
    expect(texts(none)).toEqual(['.skr name: none on this wallet', 'Seeker Genesis Token: not found', 'SKR: 0'])
    expect(seekerLines(none).some((line) => line.found)).toBe(false)
  })

  it('says it could not check, and not "none", when a lookup failed', () => {
    expect(texts({ ...none, identity: 'unknown', balance: 'unknown' })).toEqual([
      '.skr name: could not check',
      'Seeker Genesis Token: could not check',
      'SKR: could not check',
    ])
    expect(seekerLines({ ...none, identity: 'unknown', balance: 'unknown' }).some((line) => line.found)).toBe(false)
  })

  it('shows the name, the badge and the SKR balance with its value', () => {
    const lines = seekerLines({
      identity: 'ready',
      balance: 'ready',
      domain: 'angler.skr',
      isSeekerVerified: true,
      skr: { amount: 1234.5, valueUsd: 10.94 },
    })

    expect(lines.map((line) => line.text)).toEqual([
      '.skr name: angler.skr',
      'Seeker Genesis Token: Seeker verified',
      'SKR: 1,235 ($10.94)',
    ])
    expect(lines.every((line) => line.found)).toBe(true)
  })

  it('shows an SKR balance without a price as the amount alone', () => {
    expect(texts({ ...none, skr: { amount: 25, valueUsd: null } })[2]).toBe('SKR: 25')
  })

  it('does not claim "none" while it is still checking', () => {
    const lines = seekerLines({ ...none, identity: 'checking', balance: 'checking' })

    expect(lines[0]?.text).toBe('.skr name: checking...')
    expect(lines[1]?.text).toBe('Seeker Genesis Token: checking...')
    expect(lines[2]?.text).toBe('SKR: checking...')
    expect(lines[0]?.found).toBe(false)
  })
})
