import { describe, expect, it } from 'vitest'

import { formatAmount, formatPrice, formatUsd, formatUsdChange, formatUsdCompact, formatUsdWhole } from './format'

describe('format', () => {
  it('formats dollars and never shows a positive amount as $0.00', () => {
    expect(formatUsd(1234.5)).toBe('$1,234.50')
    expect(formatUsd(0.004)).toBe('<$0.01')
    expect(formatUsd(0)).toBe('$0.00')
  })

  it('writes a reserve with three significant digits, in K, M or B', () => {
    expect(formatUsdCompact(796_900)).toBe('$797K')
    expect(formatUsdCompact(797_520)).toBe('$798K')
    expect(formatUsdCompact(2_350_000)).toBe('$2.35M')
    expect(formatUsdCompact(2_700_000)).toBe('$2.70M')
    expect(formatUsdCompact(12_449)).toBe('$12.4K')
    expect(formatUsdCompact(3591.79)).toBe('$3.59K')
    expect(formatUsdCompact(1000)).toBe('$1.00K')
    expect(formatUsdCompact(2_500_000_000)).toBe('$2.50B')
  })

  it('moves a value that rounds up to 1000 of a unit to the next unit', () => {
    expect(formatUsdCompact(999_400)).toBe('$999K')
    expect(formatUsdCompact(999_999)).toBe('$1.00M')
    expect(formatUsdCompact(999.6)).toBe('$1.00K')
  })

  it('keeps three digits below one thousand dollars and never shows a positive value as $0', () => {
    expect(formatUsdCompact(412.5)).toBe('$413')
    expect(formatUsdCompact(12.345)).toBe('$12.3')
    expect(formatUsdCompact(1.78)).toBe('$1.78')
    expect(formatUsdCompact(0.004)).toBe('<$0.01')
    expect(formatUsdCompact(0)).toBe('$0.00')
  })

  it('drops the cents of a holding worth a thousand dollars or more', () => {
    expect(formatUsdWhole(602_710.4)).toBe('$602,710')
    expect(formatUsdWhole(999.5)).toBe('$999.50')
    expect(formatUsdWhole(0.004)).toBe('<$0.01')
  })

  it('signs a dollar move and leaves a move that rounds to zero unsigned', () => {
    expect(formatUsdChange(12.3)).toBe('+$12.30')
    expect(formatUsdChange(-0.5)).toBe('−$0.50')
    expect(formatUsdChange(-0.001)).toBe('$0.00')
  })

  it('keeps decimals for small amounts and compacts large ones', () => {
    expect(formatAmount(0.001000006)).toBe('0.001')
    expect(formatAmount(1257.403295)).toBe('1,257')
    expect(formatAmount(1.5)).toBe('1.5')
    expect(formatAmount(25_106_814.08)).toBe('25.11M')
    expect(formatAmount(0.000000123)).toBe('0.00000012')
  })

  // A dollar stablecoin is money: 1,234.56 USDC must not read as 1,235.
  it.each([
    [1234.56, '1,234.56'],
    [10, '10.00'],
    [0.5, '0.50'],
    [0.004, '<0.01'],
    [2_500_000, '2.5M'],
  ])('keeps the cents of %s USDC: %s', (amount, text) => {
    expect(formatAmount(amount, 'cash')).toBe(text)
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
