import { describe, expect, it } from 'vitest'

import { tokenPriceResponseSchema } from './schemas'

describe('tokenPriceResponseSchema', () => {
  it('reads an empty change or reserve as no value instead of failing the batch', () => {
    const parsed = tokenPriceResponseSchema.parse({
      data: {
        attributes: {
          token_prices: { a: null, b: '59.72' },
          h24_price_change_percentage: { a: '', b: '-0.0958' },
          total_reserve_in_usd: { a: '', b: '16053843921.7' },
        },
      },
    })

    expect(parsed.data.attributes.token_prices).toEqual({ a: null, b: 59.72 })
    expect(parsed.data.attributes.h24_price_change_percentage).toEqual({ a: null, b: -0.0958 })
    expect(parsed.data.attributes.total_reserve_in_usd).toEqual({ a: null, b: 16053843921.7 })
  })

  it('fails the batch on an empty or blank price, so a holding is not cached as unpriced', () => {
    for (const price of ['', ' ']) {
      const response = { data: { attributes: { token_prices: { a: price } } } }
      expect(tokenPriceResponseSchema.safeParse(response).success).toBe(false)
    }
  })

  it('still rejects a value that is not a number', () => {
    const response = { data: { attributes: { token_prices: { a: 'abc' } } } }
    expect(tokenPriceResponseSchema.safeParse(response).success).toBe(false)
  })
})
