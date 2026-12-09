import { describe, expect, it } from 'vitest'

import { formatStockSymbol } from './stock-symbol'

describe('formatStockSymbol', () => {
  it('upper-cases the ticker and keeps the issuer suffix lower case', () => {
    expect(formatStockSymbol('nvdax', 'NVDA')).toBe('NVDAx')
    expect(formatStockSymbol('tslaon', 'TSLA')).toBe('TSLAon')
    expect(formatStockSymbol('aaplr', 'AAPL')).toBe('AAPLr')
  })

  it('leaves a symbol that is already written well', () => {
    expect(formatStockSymbol('NVDAx', 'NVDA')).toBe('NVDAx')
  })

  it('upper-cases a symbol that does not start with the ticker', () => {
    expect(formatStockSymbol('abc', 'NVDA')).toBe('ABC')
  })
})
