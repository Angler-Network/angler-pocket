import type { StockVersion } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { cheapestWithLiquidity } from './stock-versions'

const version = (mint: string, priceUsd: number | null, liquidityUsd: number | null): StockVersion => ({
  token: {
    mint,
    symbol: mint,
    name: mint,
    issuer: 'xstocks-ecosystem',
    logoUrl: null,
    priceUsd,
    rawPriceUsd: priceUsd,
    multiplier: 1,
    multiplierSource: 'none',
    liquidityUsd,
  },
  issuerName: 'xStocks',
  chain: 'solana',
  gapPct: null,
  volume24hUsd: null,
  unreliable: null,
})

const MIN = 100_000

describe('cheapestWithLiquidity', () => {
  it('never marks a version whose price the stock guard does not trust', () => {
    const far = { ...version('far', 100, 5_000_000), unreliable: 'price_gap' as const }
    expect(cheapestWithLiquidity([far, version('deep', 131, 2_000_000), version('deeper', 132, 9_000_000)], MIN)).toBe(
      'deep',
    )
  })

  it('marks the lowest price among the versions with enough liquidity, not a cheaper one with a thin pool', () => {
    const versions = [version('thin', 120, 5_000), version('deep', 131, 2_000_000), version('deeper', 128.5, 9_000_000)]
    expect(cheapestWithLiquidity(versions, MIN)).toBe('deeper')
  })

  it('counts a pool of exactly the minimum, and not one a dollar under it', () => {
    expect(cheapestWithLiquidity([version('a', 100, MIN), version('b', 101, MIN)], MIN)).toBe('a')
    expect(cheapestWithLiquidity([version('a', 100, MIN - 1), version('b', 101, MIN)], MIN)).toBeNull()
  })

  it('marks nothing when there is nothing to compare: one version, no price or two at the same price', () => {
    expect(cheapestWithLiquidity([version('a', 100, MIN)], MIN)).toBeNull()
    expect(cheapestWithLiquidity([version('a', null, MIN), version('b', 101, MIN)], MIN)).toBeNull()
    expect(cheapestWithLiquidity([version('a', 100, MIN), version('b', 100, MIN)], MIN)).toBeNull()
    expect(cheapestWithLiquidity([version('a', 100, null), version('b', 101, null)], MIN)).toBeNull()
  })
})
