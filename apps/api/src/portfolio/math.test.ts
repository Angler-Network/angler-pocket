import { describe, expect, it } from 'vitest'

import { address } from '../../test-support/helpers'
import { SKR_MINT, WSOL_MINT } from '../solana/constants'
import { buildPortfolio } from './math'
import type { SnapshotMap, TokenSnapshot } from '../core/token-types'

const rules = { minValueUsd: 1, minLiquidityUsd: 1000 }
const now = new Date('2026-12-08T10:00:00Z')
const wallet = address(0)

function snapshot(mint: string, fields: Partial<TokenSnapshot>): TokenSnapshot {
  return {
    mint,
    symbol: 'TKN',
    name: 'Token',
    logoUrl: null,
    priceUsd: 1,
    rawPriceUsd: 1,
    multiplier: 1,
    multiplierSource: 'none',
    change24hPct: 0,
    reserveUsd: 1_000_000,
    topPoolAddress: null,
    topPoolReserveUsd: 500_000,
    ...fields,
  }
}

function build(balances: { mint: string; amount: number }[], snapshots: SnapshotMap) {
  return buildPortfolio({ wallet, balances, snapshots, rules, now })
}

describe('buildPortfolio', () => {
  const [a, b, c] = [address(1), address(2), address(3)] as [string, string, string]

  it('sums accounts of one mint, sorts by value, and totals the value', () => {
    const portfolio = build(
      [
        { mint: a, amount: 10 },
        { mint: b, amount: 100 },
        { mint: a, amount: 5 },
      ],
      new Map([
        [a, snapshot(a, { priceUsd: 2 })],
        [b, snapshot(b, { priceUsd: 0.5 })],
      ]),
    )
    expect(portfolio.holdings.map((h) => [h.mint, h.amount, h.valueUsd])).toEqual([
      [b, 100, 50],
      [a, 15, 30],
    ])
    expect(portfolio.totalValueUsd).toBe(80)
  })

  it('derives the 24 h change from each token change and its previous value', () => {
    const portfolio = build(
      [
        { mint: a, amount: 1 },
        { mint: b, amount: 1 },
      ],
      new Map([
        [a, snapshot(a, { priceUsd: 110, change24hPct: 10 })],
        [b, snapshot(b, { priceUsd: 45, change24hPct: -10 })],
      ]),
    )
    // Previous values: 100 and 50. Now: 110 and 45.
    expect(portfolio.change24hUsd).toBeCloseTo(5)
    expect(portfolio.change24hPct).toBeCloseTo((5 / 150) * 100)
  })

  it('ignores tokens without a change and survives a -100 % change', () => {
    const portfolio = build(
      [
        { mint: a, amount: 1 },
        { mint: b, amount: 1 },
      ],
      new Map([
        [a, snapshot(a, { priceUsd: 10, change24hPct: null })],
        [b, snapshot(b, { priceUsd: 10, change24hPct: -100 })],
      ]),
    )
    expect(portfolio.totalValueUsd).toBe(20)
    expect(portfolio.change24hUsd).toBe(0)
    expect(portfolio.change24hPct).toBeNull()
  })

  it('drops unknown, illiquid and dust tokens but keeps tokens whose pricing failed', () => {
    const portfolio = build(
      [
        { mint: a, amount: 10 },
        { mint: b, amount: 10 },
        { mint: c, amount: 0.5 },
        { mint: address(4), amount: 10 },
        { mint: address(5), amount: 10 },
      ],
      new Map<string, TokenSnapshot | null>([
        [a, snapshot(a, { priceUsd: 5 })],
        [b, snapshot(b, { priceUsd: 5, reserveUsd: 10 })],
        [c, snapshot(c, { priceUsd: 1 })],
        [address(4), null],
      ]),
    )
    expect(portfolio.holdings.map((h) => h.mint)).toEqual([a, address(5)])
    expect(portfolio.holdings[1]).toMatchObject({ priceUsd: null, valueUsd: null })
    expect(portfolio.totalValueUsd).toBe(50)
  })

  it('keeps SKR when its balance is dust, while other dust is dropped', () => {
    const dust = address(6)
    const portfolio = build(
      [
        { mint: SKR_MINT, amount: 20 },
        { mint: dust, amount: 20 },
      ],
      new Map<string, TokenSnapshot | null>([
        [SKR_MINT, snapshot(SKR_MINT, { symbol: 'SKR', priceUsd: 0.0086, reserveUsd: 500 })],
        [dust, snapshot(dust, { priceUsd: 0.0086, reserveUsd: 500 })],
      ]),
    )
    expect(portfolio.holdings.map((h) => h.mint)).toEqual([SKR_MINT])
    expect(portfolio.holdings[0]).toMatchObject({ symbol: 'SKR', amount: 20 })
  })

  it('names native SOL and merges it with wrapped SOL', () => {
    const portfolio = build(
      [
        { mint: WSOL_MINT, amount: 2 },
        { mint: WSOL_MINT, amount: 1 },
        { mint: a, amount: 0 },
      ],
      new Map([[WSOL_MINT, snapshot(WSOL_MINT, { symbol: 'WSOL', name: 'Wrapped SOL', priceUsd: 100 })]]),
    )
    expect(portfolio.holdings).toHaveLength(1)
    expect(portfolio.holdings[0]).toMatchObject({ symbol: 'SOL', name: 'Solana', amount: 3, valueUsd: 300 })
  })
})
