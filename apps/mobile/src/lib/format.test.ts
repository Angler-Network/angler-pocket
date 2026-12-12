import { describe, expect, it } from 'vitest'

import { formatAmount, formatPrice, formatUsd, formatUsdChange, formatUsdCompact, formatUsdWhole } from './format'

describe('format', () => {
  it('formats dollars and never shows a positive amount as $0.00', () => {
    expect(formatUsd(1234.5)).toBe('$1,234.50')
    expect(formatUsd(0.004)).toBe('<$0.01')
    expect(formatUsd(0)).toBe('$0.00')
  })

  it('writes one thousand dollars and more as K, M or B', () => {
    expect(formatUsdCompact(999.99)).toBe('$999.99')
    expect(formatUsdCompact(1000)).toBe('$1K')
    expect(formatUsdCompact(3591.79)).toBe('$3.59K')
    expect(formatUsdCompact(4_041_631.44)).toBe('$4.04M')
    expect(formatUsdCompact(2_500_000_000)).toBe('$2.5B')
    expect(formatUsdCompact(999_999)).toBe('$1M')
    expect(formatUsdCompact(0.004)).toBe('<$0.01')
  })

  it('drops the cents of a holding worth a thousand dollars or more', () => {
    expect(formatUsdWhole(602_710.4)).toBe('$602,710')
    expect(formatUsdWhole(999.5)).toBe('$999.50')
    expect(formatUsdWhole(0.004)).toBe('<$0.01')
  })

  it('signs a dollar move and leaves a move that rounds to zero unsigned', () => {
    expect(formatUsdChange(12.3)).toBe('+$12.30')
    expect(formatUsdChange(-0.5)).toBe('-$0.50')
    expect(formatUsdChange(-0.001)).toBe('$0.00')
  })

  it('keeps decimals for small amounts and compacts large ones', () => {
    expect(formatAmount(0.001000006)).toBe('0.001')
    expect(formatAmount(1257.403295)).toBe('1,257')
    expect(formatAmount(1.5)).toBe('1.5')
    expect(formatAmount(25_106_814.08)).toBe('25.11M')
    expect(formatAmount(0.000000123)).toBe('0.00000012')
  })

  it('never shows a nonzero dust balance as 0', () => {
    expect(formatAmount(0.000000004)).toBe('<0.00000001')
    expect(formatAmount(0)).toBe('0')
  })

  it('keeps significant digits for a token price under one dollar', () => {
    expect(formatPrice(0.000004123)).toBe('$0.000004123')
    expect(formatPrice(0.5)).toBe('$0.50')
    expect(formatPrice(0.82341)).toBe('$0.8234')
  })

  it('shows cents from one dollar and handles zero', () => {
    expect(formatPrice(142.3)).toBe('$142.30')
    expect(formatPrice(0)).toBe('$0.00')
  })
})
