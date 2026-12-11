import { describe, expect, it, vi } from 'vitest'

import type { TokenSnapshot } from '../portfolio/types'
import { createStockGuard, unreliableReason, type GuardSettings } from './guard'

const settings: GuardSettings = { liquidityFloorUsd: 10_000, maxReferenceGapPct: 5 }

function snapshot(
  priceUsd: number | null,
  topPoolReserveUsd: number | null,
  { rawPriceUsd = priceUsd, multiplier = 1 } = {},
): TokenSnapshot {
  return {
    mint: 'mint',
    symbol: 'JNJx',
    name: null,
    logoUrl: null,
    priceUsd,
    rawPriceUsd,
    multiplier,
    multiplierSource: multiplier === 1 ? 'none' : 'token-2022 scaledUiAmountConfig',
    change24hPct: null,
    reserveUsd: null,
    topPoolAddress: null,
    topPoolReserveUsd,
  }
}

// The numbers of the live smoke failure of 11 December 2026: JNJ shown at $1,918.86 from a $1.78 pool, Coingecko $259.17.
const JNJ_SHOWN = 1918.86
const JNJ_COINGECKO = 259.17

describe('the price of a tokenized stock that cannot be trusted', () => {
  it.each([
    ['JNJ as it was live: a $1.78 pool, far from Coingecko', snapshot(JNJ_SHOWN, 1.78), JNJ_COINGECKO, 'thin_pool'],
    ['the same pool with the Coingecko price unknown', snapshot(JNJ_SHOWN, 1.78), undefined, 'thin_pool'],
    ['a pool with no known reserve', snapshot(100, null), 100, 'thin_pool'],
    ['no snapshot at all', null, 100, 'thin_pool'],
    ['a pool just under the floor', snapshot(100, 9999.99), 100, 'thin_pool'],
    [
      'JNJ with a deep pool and the same price: the reference alone decides',
      snapshot(JNJ_SHOWN, 50_000),
      JNJ_COINGECKO,
      'price_gap',
    ],
    ['a stock with no multiplier, 40% above Coingecko', snapshot(140, 50_000), 100, 'price_gap'],
    ['a pool 6% below Coingecko, over the limit', snapshot(94, 50_000), 100, 'price_gap'],
    ['a pool 2% above Coingecko (AVGO on 11 December)', snapshot(102, 50_000), 100, null],
    ['a pool exactly at the floor', snapshot(100, 10_000), 100, null],
    // The per-share price is compared, not the raw pool price: 110 raw is 100 after the multiplier of 1.1.
    [
      'a multiplier of 1.1: the raw price is 10% off but the share price is not',
      snapshot(100, 50_000, { rawPriceUsd: 110, multiplier: 1.1 }),
      100,
      null,
    ],
    ['a deep pool with the Coingecko price unknown', snapshot(JNJ_SHOWN, 50_000), undefined, null],
  ] as const)('%s', (_name, token, reference, expected) => {
    expect(unreliableReason(token, reference, settings)).toBe(expected)
  })
})

describe('the stock guard', () => {
  const snapshots = new Map([
    ['jnj', snapshot(JNJ_SHOWN, 1.78)],
    ['gap', snapshot(JNJ_SHOWN, 50_000)],
    ['nvda', snapshot(129, 2_000_000)],
    ['no-data', null],
  ])
  const referencesOf = (mints: readonly string[]) =>
    Promise.resolve(new Map(mints.map((mint) => [mint, mint === 'nvda' ? 129.4 : JNJ_COINGECKO])))

  it('asks Coingecko for the stocks with a deep pool only, and names each stock it rejects', async () => {
    const referencePrices = vi.fn(referencesOf)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const guard = createStockGuard({ snapshots: () => Promise.resolve(snapshots), referencePrices }, settings)

    const assessment = await guard.assess(['jnj', 'gap', 'nvda', 'no-data', 'jnj'])
    expect(assessment.unreliable).toEqual(
      new Map([
        ['jnj', 'thin_pool'],
        ['gap', 'price_gap'],
        ['no-data', 'thin_pool'],
      ]),
    )
    expect(assessment).toMatchObject({ unreadable: new Set(), referenceFailed: false })
    expect(referencePrices).toHaveBeenCalledWith(['gap', 'nvda'])
    expect(warn).toHaveBeenCalledTimes(3)
    warn.mockRestore()
  })

  // A read that failed is not a verdict: a Coingecko outage must not list every stock as one with no reliable price.
  it('does not judge a stock whose snapshot was not read, and says so', async () => {
    const outage = new Map<string, TokenSnapshot | null>([['nvda', snapshot(129, 2_000_000)]])
    const guard = createStockGuard(
      { snapshots: () => Promise.resolve(outage), referencePrices: referencesOf },
      settings,
    )
    const assessment = await guard.assess(['jnj', 'nvda'])
    expect(assessment.unreliable.size).toBe(0)
    expect(assessment.unreadable).toEqual(new Set(['jnj']))
  })

  it('applies the depth rule and says so when the reference prices cannot be read', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const referencePrices = () => Promise.reject(new Error('coingecko answered 429'))
    const guard = createStockGuard({ snapshots: () => Promise.resolve(snapshots), referencePrices }, settings)
    const assessment = await guard.assess(['jnj', 'gap', 'nvda'])
    expect(assessment.unreliable).toEqual(new Map([['jnj', 'thin_pool']]))
    expect(assessment.referenceFailed).toBe(true)
    warn.mockRestore()
  })
})
