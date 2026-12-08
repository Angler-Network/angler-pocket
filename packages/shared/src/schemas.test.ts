import { describe, expect, it } from 'vitest'

import { newsItemSchema, solanaAddressSchema } from './schemas'

describe('solanaAddressSchema', () => {
  it('accepts a 32-byte base58 key', () => {
    expect(solanaAddressSchema.safeParse('11111111111111111111111111111111').success).toBe(true)
  })

  it('rejects base58 text that does not decode to 32 bytes', () => {
    expect(solanaAddressSchema.safeParse('z'.repeat(44)).success).toBe(false)
    expect(solanaAddressSchema.safeParse('1'.repeat(33)).success).toBe(false)
  })
})

describe('newsItemSchema', () => {
  const item = {
    id: '1',
    title: 't',
    summary: null,
    url: 'https://example.com/a',
    source: null,
    coins: [],
    importance: 10,
    publishedAt: '2026-12-08T10:00:00.000Z',
    reaction: null,
  }

  it('accepts an http link and refuses any other scheme', () => {
    expect(newsItemSchema.safeParse(item).success).toBe(true)
    expect(newsItemSchema.safeParse({ ...item, url: 'javascript:alert(1)' }).success).toBe(false)
  })
})
