import { describe, expect, it } from 'vitest'

import { computeUnitLimit, loadedDataLimit, priorityPrice } from './limits'

const BOUNDS = { minMicroLamports: 20_000, maxLamports: 500_000 }

describe('computeUnitLimit', () => {
  // The wallet refuses a transaction whose limit is too tight for the instructions it adds, so each figure has a floor.
  it.each([
    ['used plus 15% and 20,000', null, 400_000, 480_000],
    ['never under the limit of the route', 600_000, 400_000, 600_000],
    ['at least the 200,000 of the wallet recipe', null, 50_000, 200_000],
    ['at most the ceiling of Solana', null, 1_390_000, 1_400_000],
  ])('%s', (_name, route, used, expected) => {
    expect(computeUnitLimit(route, used)).toBe(expected)
  })
})

describe('loadedDataLimit', () => {
  it.each([
    // 2,500,000 rounded up to whole KiB, and 16 KiB more.
    ['loaded plus 25% and 16 KiB', 2_000_000, 2_516_992],
    ['at least 1 MiB', 100_000, 1024 * 1024],
    ['at most 64 MiB', 80_000_000, 64 * 1024 * 1024],
  ])('%s', (_name, loaded, expected) => {
    expect(loadedDataLimit(loaded)).toBe(expected)
  })
})

describe('priorityPrice', () => {
  it.each([
    ['the 75th percentile of the fees that were paid', [0, 10_000, 30_000, 50_000], 480_000, 50_000],
    // Six distinct fees: the 75th percentile is neither the largest nor the smallest.
    ['the 75th percentile, not the largest', [5_000, 10_000, 25_000, 40_000, 60_000, 200_000], 480_000, 60_000],
    ['no less than the floor', [0, 1_000, 2_000], 480_000, 20_000],
    ['the floor when no fee is known', [], 480_000, 20_000],
    // 500,000 lamports over 1.4M units is 357,142 micro-lamports a unit.
    ['no more than the budget of one swap', [900_000, 900_000, 900_000], 1_400_000, 357_142],
  ])('%s', (_name, fees, units, expected) => {
    expect(priorityPrice(fees, units, BOUNDS)).toBe(expected)
  })

  it('lets the cap win over the floor', () => {
    expect(priorityPrice([], 1_400_000, { minMicroLamports: 20_000, maxLamports: 1_000 })).toBe(714)
  })
})
