import type { WalletBuy } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { toBuyContent, toNewsAfterBuyContent } from './smart-wallet-notification'

const WALLET = '78cqwRaYJRQpGk3w3QxwYbGZrFqVn1m9Sa9xJHkSaK4'
const MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const buy: WalletBuy = {
  wallet: WALLET,
  signature: 'sig',
  at: '2026-12-13T10:00:00.000Z',
  mint: MINT,
  symbol: 'NVDAx',
  amountUsd: 1234,
  news: { id: '1', title: 'Chipmaker beats estimates', source: 'Wire', publishedAt: '2026-12-13T10:14:20.000Z' },
}

describe('toBuyContent', () => {
  it('names the short wallet, the amount and the symbol, and opens the token', () => {
    expect(toBuyContent(buy)).toMatchObject({ title: '78cqwR…SaK4 bought $1.23K of NVDAx', data: { mint: MINT } })
  })

  it('leaves the amount out when no price is known', () => {
    expect(toBuyContent({ ...buy, amountUsd: null }).title).toBe('78cqwR…SaK4 bought NVDAx')
  })

  it('writes the short mint when the symbol is not known', () => {
    expect(toBuyContent({ ...buy, symbol: null, amountUsd: 50 }).title).toBe('78cqwR…SaK4 bought $50.0 of EPjFWd…Dt1v')
  })
})

describe('toNewsAfterBuyContent', () => {
  it('links the news to the buy with the minutes between them', () => {
    expect(toNewsAfterBuyContent(buy)).toEqual({
      title: 'News about NVDAx came 14 min after 78cqwR…SaK4 bought',
      body: 'Chipmaker beats estimates',
      data: { mint: MINT },
    })
  })

  it('has no text for a buy without news, and never counts a negative gap', () => {
    expect(toNewsAfterBuyContent({ ...buy, news: null })).toBeNull()
    const early = { ...buy, at: '2026-12-13T11:00:00.000Z' }
    expect(toNewsAfterBuyContent(early)?.title).toContain('came 0 min')
  })
})
