import { SMART_WALLET_MIN_NOTES_FOR_RATE, type SmartWallet } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { boughtLine, followedLine, hiddenCount, newestFirst, rateText, visibleWallets } from './wallet-list'

const wallet = (over: Partial<SmartWallet>): SmartWallet => ({
  wallet: '11111111111111111111111111111111',
  n: 5,
  k: 3,
  rate: 0.6,
  likelyMarketMaker: false,
  lastNoteAt: null,
  notes: [],
  ...over,
})

describe('visibleWallets', () => {
  const list = [
    wallet({ wallet: 'a', n: 9 }),
    wallet({ wallet: 'b', likelyMarketMaker: true }),
    wallet({ wallet: 'c', n: 2 }),
  ]

  it('keeps the order of the API and hides likely market makers', () => {
    expect(visibleWallets(list, false).map((entry) => entry.wallet)).toEqual(['a', 'c'])
    expect(hiddenCount(list)).toBe(1)
  })

  it('shows them, in place, when asked', () => {
    expect(visibleWallets(list, true).map((entry) => entry.wallet)).toEqual(['a', 'b', 'c'])
  })
})

describe('the rate', () => {
  it('is shown from the least number of notes, and never before', () => {
    expect(rateText(wallet({ n: SMART_WALLET_MIN_NOTES_FOR_RATE, rate: 2 / 3 }))).toBe('67%')
    expect(rateText(wallet({ n: SMART_WALLET_MIN_NOTES_FOR_RATE - 1, rate: 1 }))).toBeNull()
    expect(rateText(wallet({ n: 10, rate: null }))).toBeNull()
  })

  it('leaves the counts alone under that number', () => {
    const few = wallet({ n: 2, k: 1, rate: 0.5 })
    expect(followedLine(few)).toBe('Price followed 1 of 2')
    expect(followedLine(wallet({ n: 5, k: 3, rate: 0.6 }))).toBe('Price followed 3 of 5 · 60%')
    expect(boughtLine(1)).toBe('Bought before the news 1 time')
    expect(boughtLine(5)).toBe('Bought before the news 5 times')
  })
})

describe('newestFirst', () => {
  it('sorts the notes without changing the list it was given', () => {
    const note = (id: string, publishedAt: string) => ({
      id,
      symbol: 'X',
      mint: '11111111111111111111111111111111',
      publishedAt,
      netUsd: 1,
      priceAfterPct: 1,
    })
    const notes = [note('old', '2026-12-01T10:00:00.000Z'), note('new', '2026-12-09T10:00:00.000Z')]
    expect(newestFirst(notes).map((entry) => entry.id)).toEqual(['new', 'old'])
    expect(notes[0]?.id).toBe('old')
  })
})
