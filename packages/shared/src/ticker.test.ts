import { describe, expect, it } from 'vitest'

import { tickerKey, tickerSchema } from './ticker'

describe('tickerSchema', () => {
  it.each(['NVDA', 'nvda', 'A', 'BRK.B', 'BF-b', 'GOOGL', 'ABC123'])('accepts %s', (ticker) => {
    expect(tickerSchema.safeParse(ticker).success).toBe(true)
  })

  it.each(['', 'TOOLONGX', 'BRK.', 'BRK.BB', 'BRK.1', 'BRK B', 'NV$A', 'BRK..B'])('rejects %j', (ticker) => {
    expect(tickerSchema.safeParse(ticker).success).toBe(false)
  })
})

describe('tickerKey', () => {
  it.each([
    ['BF.B', 'BFB'],
    ['bf-b', 'BFB'],
    ['BFB', 'BFB'],
    ['nvda', 'NVDA'],
  ])('%s is %s', (ticker, key) => {
    expect(tickerKey(ticker)).toBe(key)
  })
})
