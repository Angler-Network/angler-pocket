import { describe, expect, it, vi } from 'vitest'

import { testConfig } from '../testing'
import { createReferencePrices } from './reference-prices'

describe('reference prices', () => {
  it('reads each mint once within the cache time, and a mint with no price is not asked again', async () => {
    const coinPrices = vi.fn((mints: readonly string[]) =>
      Promise.resolve(new Map(mints.flatMap((mint) => (mint === 'a' ? [[mint, 259.17] as const] : [])))),
    )
    const referencePrices = createReferencePrices(testConfig, { coinPrices })
    expect(await referencePrices(['a', 'b'])).toEqual(new Map([['a', 259.17]]))
    expect(await referencePrices(['a', 'b'])).toEqual(new Map([['a', 259.17]]))
    expect(coinPrices).toHaveBeenCalledTimes(1)
  })

  it('answers with what it has when Coingecko fails, so the guard rests on the pool depth', async () => {
    const coinPrices = vi.fn(() => Promise.reject(new Error('coingecko answered 429')))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(await createReferencePrices(testConfig, { coinPrices })(['a'])).toEqual(new Map())
    warn.mockRestore()
  })
})
