import { describe, expect, it } from 'vitest'

import { shortAddress } from './short-address'

describe('shortAddress', () => {
  it.each([
    ['78cqwRDHmBN1tqgBuUbFDaRGuvfTUjc4ARt3Pt5SaK4', '78cqwR…SaK4'],
    ['So11111111111111111111111111111111111111112', 'So1111…1112'],
    // Cutting a value this short would hide nothing and add a character.
    ['ABCDEFGHIJK', 'ABCDEFGHIJK'],
  ])('%s becomes %s', (value, short) => {
    expect(shortAddress(value)).toBe(short)
  })
})
