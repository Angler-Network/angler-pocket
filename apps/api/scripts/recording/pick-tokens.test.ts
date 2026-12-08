import { describe, expect, it } from 'vitest'

import type { MarketCoin } from './coingecko'
import { pickCoins } from './pick-tokens'

const coin = (id: string, symbol: string, marketCap: number | null): MarketCoin => ({
  id,
  symbol,
  name: id,
  market_cap: marketCap,
})

describe('pickCoins', () => {
  const ecosystem = [
    coin('jupiter', 'jup', 300),
    coin('usd-coin', 'usdc', 9000),
    coin('solana', 'sol', 5000),
    coin('fake-sol', 'sol', 10),
    coin('odd', 'a-b', 400),
    coin('unlisted', 'zzz', null),
  ]

  it('leaves out the excluded category ids, orders by market cap and keeps one coin per symbol', () => {
    const picked = pickCoins(ecosystem, new Set(['usd-coin']), 10)
    expect(picked.map((c) => c.id)).toEqual(['solana', 'jupiter', 'unlisted'])
  })

  it('keeps only the top coins', () => {
    expect(pickCoins(ecosystem, new Set(), 2).map((c) => c.id)).toEqual(['usd-coin', 'solana'])
  })
})
