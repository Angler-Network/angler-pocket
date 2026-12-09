const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** Shown in place of a value that has no price. */
export const UNPRICED = '—'

const MIN_USD = 0.01
// A token price below one dollar keeps this many significant digits, so $0.000004123 does not read as <$0.01.
const PRICE_MAX_SIGNIFICANT_DIGITS = 4
const PRICE_SIGNIFICANT_BELOW = 1
const COMPACT_FROM = 1_000_000
const WHOLE_FROM = 1000
const TWO_DECIMALS_FROM = 1
const FOUR_DECIMALS_FROM = 0.0001
const MAX_AMOUNT_DECIMALS = 8
const MIN_AMOUNT = 10 ** -MAX_AMOUNT_DECIMALS

export function formatUsd(value: number): string {
  if (value > 0 && value < MIN_USD) return `<${usd.format(MIN_USD)}`
  return usd.format(value)
}

const usdCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 2,
})

/** A large reserve or total as $3.98M or $12.4K, which reads in one glance. Below one thousand it keeps cents. */
export function formatUsdCompact(value: number): string {
  return value >= WHOLE_FROM ? usdCompact.format(value) : formatUsd(value)
}

// Significant digits alone would print $0.5; a price always carries cents.
const SINGLE_DECIMAL = /\.\d$/

const smallPrice = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumSignificantDigits: PRICE_MAX_SIGNIFICANT_DIGITS,
})

/** A token price: cents from one dollar up, significant digits below it. For totals and values use formatUsd. */
export function formatPrice(value: number): string {
  if (value > 0 && value < PRICE_SIGNIFICANT_BELOW) return smallPrice.format(value).replace(SINGLE_DECIMAL, '$&0')
  return usd.format(value)
}

/** Signed dollar move, for example +$12.30. A move that rounds to zero carries no sign. */
export function formatUsdChange(value: number): string {
  const rounded = Number(value.toFixed(2))
  const formatted = usd.format(Math.abs(rounded))
  if (rounded === 0) return formatted
  return `${rounded > 0 ? '+' : '-'}${formatted}`
}

function decimalsFor(amount: number): number {
  if (amount >= WHOLE_FROM) return 0
  if (amount >= TWO_DECIMALS_FROM) return 2
  if (amount >= FOUR_DECIMALS_FROM) return 4
  return MAX_AMOUNT_DECIMALS
}

/** Token amounts keep more decimals when small, so a dust balance does not read as zero. */
export function formatAmount(amount: number): string {
  if (amount > 0 && amount < MIN_AMOUNT) return `<${MIN_AMOUNT.toFixed(MAX_AMOUNT_DECIMALS)}`
  if (amount >= COMPACT_FROM) {
    return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(amount)
  }
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: decimalsFor(amount) }).format(amount)
}
