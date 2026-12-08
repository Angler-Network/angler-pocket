import { describe, expect, it } from 'vitest'

import { tokenPriceResponseSchema } from './schemas'

describe('tokenPriceResponseSchema', () => {
  it('reads an empty string or null as no value instead of failing the batch', () => {
    const parsed = tokenPriceResponseSchema.parse({
      data: {
        attributes: {
          token_prices: { a: null, b: '59.72' },
          h24_price_change_percentage: { a: '', b: '-0.0958' },
          total_reserve_in_usd: { a: '2655.97', b: '16053843921.7' },
        },
      },
    })

    expect(parsed.data.attributes.token_prices).toEqual({ a: null, b: 59.72 })
    expect(parsed.data.attributes.h24_price_change_percentage).toEqual({ a: null, b: -0.0958 })
  })

  it('still rejects a value that is not a number', () => {
    const response = { data: { attributes: { token_prices: { a: 'abc' } } } }
    expect(tokenPriceResponseSchema.safeParse(response).success).toBe(false)
  })
})
