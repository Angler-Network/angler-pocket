import { describe, expect, it, vi } from 'vitest'

import type { TokenSnapshot } from '../core/token-types'
import { createStockGuard } from './guard'
import { createPriceCheck } from './price-check'

const STOCK = 'XsGVi5eo1Dh2zUpic4qACcjuWGjNv8GCt3dm5XcX6Dn'
const COIN = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'

const snapshot = (priceUsd: number, topPoolReserveUsd: number): TokenSnapshot => ({
  mint: 'mint',
  symbol: null,
  name: null,
  logoUrl: null,
  priceUsd,
  rawPriceUsd: priceUsd,
  multiplier: 1,
  multiplierSource: 'none',
  change24hPct: null,
  reserveUsd: null,
  topPoolAddress: null,
  topPoolReserveUsd,
})

// JNJ on 11 December 2026: shown at $1,918.86 from a $1.78 pool, Coingecko $259.17.
describe('the price check of the news and the alerts of a wallet', () => {
  it.each([
    ['a stock with a pool under the floor', STOCK, new Map([[STOCK, snapshot(1918.86, 1.78)]]), 259.17, false],
    [
      'a stock with a deep pool far from Coingecko',
      STOCK,
      new Map([[STOCK, snapshot(1918.86, 50_000)]]),
      259.17,
      false,
    ],
    ['a stock whose snapshot was not read', STOCK, new Map<string, TokenSnapshot | null>(), 259.17, false],
    ['a stock with a reliable price', STOCK, new Map([[STOCK, snapshot(259.4, 2_000_000)]]), 259.17, true],
    // The guard is for the tokenized stocks: a crypto token with a thin pool keeps its reaction.
    ['a token that is not a stock, with a thin pool', COIN, new Map([[COIN, snapshot(1, 1.78)]]), undefined, true],
  ])('%s', async (_name, mint, snapshots, reference, expected) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const guard = createStockGuard(
      {
        snapshots: () => Promise.resolve(snapshots),
        referencePrices: () => Promise.resolve(new Map(reference === undefined ? [] : [[STOCK, reference]])),
      },
      { liquidityFloorUsd: 10_000, maxReferenceGapPct: 5, noteReferenceGapPct: 1 },
    )
    const check = createPriceCheck({ has: (candidate) => Promise.resolve(candidate === STOCK) }, guard)
    expect(await check(mint)).toBe(expected)
    warn.mockRestore()
  })

  it('does not show the price of a stock while the reference prices cannot be read', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const guard = createStockGuard(
      {
        snapshots: () => Promise.resolve(new Map([[STOCK, snapshot(259.4, 2_000_000)]])),
        referencePrices: () => Promise.reject(new Error('coingecko answered 429')),
      },
      { liquidityFloorUsd: 10_000, maxReferenceGapPct: 5, noteReferenceGapPct: 1 },
    )
    expect(await createPriceCheck({ has: () => Promise.resolve(true) }, guard)(STOCK)).toBe(false)
    warn.mockRestore()
  })
})
