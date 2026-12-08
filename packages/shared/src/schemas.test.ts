import { describe, expect, it } from 'vitest'

import { solanaAddressSchema } from './schemas'

describe('solanaAddressSchema', () => {
  it('accepts a 32-byte base58 key', () => {
    expect(solanaAddressSchema.safeParse('11111111111111111111111111111111').success).toBe(true)
  })

  it('rejects base58 text that does not decode to 32 bytes', () => {
    expect(solanaAddressSchema.safeParse('z'.repeat(44)).success).toBe(false)
    expect(solanaAddressSchema.safeParse('1'.repeat(33)).success).toBe(false)
  })
})
