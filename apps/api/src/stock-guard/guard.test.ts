import { describe, expect, it, vi } from 'vitest'

import type { TokenSnapshot } from '../core/token-types'
import { allVenuesOf, createStockGuard, unreliableReason, type GuardSettings } from './guard'

const settings: GuardSettings = { liquidityFloorUsd: 10_000, maxReferenceGapPct: 5, noteReferenceGapPct: 1 }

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
// AVGO on 11 December: the pool price $345.82, the all-venue price $347.26 (CoinGecko RWA data).
const AVGO_SHOWN = 345.82
const AVGO_ALL_VENUES = 347.26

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
    ['a pool 2% above the all-venue price (AVGO is kept with a note)', snapshot(102, 50_000), 100, null],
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

describe('the all-venue price next to a pool price that stays', () => {
  it.each([
    ['AVGO on 11 December: 0.41% under, under the note level', AVGO_SHOWN, AVGO_ALL_VENUES, false],
    ['a pool 2% above: noted', 102, 100, true],
    ['a pool 2% under: noted', 98, 100, true],
    ['a pool exactly at the note level: not noted', 101, 100, false],
  ])('%s', (_name, pool, reference, gapNoted) => {
    const found = allVenuesOf(pool, reference, settings)
    expect(found).toMatchObject({ priceUsd: reference, gapNoted })
    expect(found?.poolGapPct).toBeCloseTo(((pool - reference) / reference) * 100)
  })

  it('is null with no pool price or no all-venue price', () => {
    expect(allVenuesOf(null, 100, settings)).toBeNull()
    expect(allVenuesOf(100, undefined, settings)).toBeNull()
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
    // The all-venue price is kept for a stock that stays, and for the one that went by its gap.
    expect(assessment.references).toEqual(
      new Map([
        ['gap', JNJ_COINGECKO],
        ['nvda', 129.4],
      ]),
    )
    expect(referencePrices).toHaveBeenCalledWith(['gap', 'nvda'])
    expect(warn).toHaveBeenCalledTimes(3)
    warn.mockRestore()
  })

  // A read that failed is not a verdict: a Coingecko outage must not list every stock as one with no reliable price.
  it('does not rate a stock whose snapshot was not read, and says so', async () => {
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
