import { signOf } from './change'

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

const COMPACT_UNITS = [
  { from: 1e3, suffix: 'K' },
  { from: 1e6, suffix: 'M' },
  { from: 1e9, suffix: 'B' },
  { from: 1e12, suffix: 'T' },
]
const COMPACT_DECIMALS = 2
const COMPACT_UNIT_STEP = 1000

/**
 * 3.59K, 4.04M, 2.5B. Written by hand: on Android, Intl compact notation works for a plain number but not together with
 * the currency style (it printed $4,040,545.91 for a reserve). A value that rounds up to 1000 of a unit moves to the next.
 */
function compactNumber(value: number): string {
  let text = String(value)
  for (const { from, suffix } of COMPACT_UNITS) {
    const scaled = Number((value / from).toFixed(COMPACT_DECIMALS))
    if (scaled < 1) break
    text = `${scaled}${suffix}`
    if (scaled < COMPACT_UNIT_STEP) break
  }
  return text
}

const SIGNIFICANT_DIGITS = 3
const TENS_FROM = 10
const HUNDREDS_FROM = 100

/** The digits of a scaled value (1 to 999) with three significant digits: 797, 79.7, 7.97. */
function threeSignificant(scaled: number): string {
  if (scaled >= HUNDREDS_FROM) return scaled.toFixed(0)
  return scaled.toFixed(scaled >= TENS_FROM ? 1 : 2)
}

/**
 * A reserve or a total in one format, three significant digits: $797K, $2.35M, $12.4K. A value that rounds up to 1000 of a
 * unit moves to the next, so 999,999 is $1.00M. Below one thousand dollars the value keeps three digits as well ($412).
 */
export function formatUsdCompact(value: number): string {
  if (value < MIN_USD) return value > 0 ? `<${usd.format(MIN_USD)}` : usd.format(value)
  const small = value.toPrecision(SIGNIFICANT_DIGITS)
  if (Number(small) < WHOLE_FROM) return `$${small}`
  const last = COMPACT_UNITS.at(-1)!
  const { from, suffix } =
    COMPACT_UNITS.find((unit) => Number(threeSignificant(value / unit.from)) < COMPACT_UNIT_STEP) ?? last
  return `$${threeSignificant(value / from)}${suffix}`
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

const usdWhole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

/** What a holding is worth: whole dollars from one thousand up, where cents are noise; below it, cents. */
export function formatUsdWhole(value: number): string {
  return value >= WHOLE_FROM ? usdWhole.format(value) : formatUsd(value)
}

/** Signed dollar move, for example +$12.30. A move that rounds to zero carries no sign. */
export function formatUsdChange(value: number): string {
  const rounded = Number(value.toFixed(2))
  const formatted = usd.format(Math.abs(rounded))
  if (rounded === 0) return formatted
  return `${signOf(rounded)}${formatted}`
}

function decimalsFor(amount: number): number {
  if (amount >= WHOLE_FROM) return 0
  if (amount >= TWO_DECIMALS_FROM) return 2
  if (amount >= FOUR_DECIMALS_FROM) return 4
  return MAX_AMOUNT_DECIMALS
}

const cashAmount = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * Token amounts keep more decimals when small, so a dust balance does not read as zero. `cash` is a dollar stablecoin such
 * as USDC: it always keeps its cents ("1,234.56"), as a dollar amount does.
 */
export function formatAmount(amount: number, kind: 'token' | 'cash' = 'token'): string {
  if (kind === 'cash') {
    if (amount > 0 && amount < MIN_USD) return `<${MIN_USD}`
    return amount >= COMPACT_FROM ? compactNumber(amount) : cashAmount.format(amount)
  }
  if (amount > 0 && amount < MIN_AMOUNT) return `<${MIN_AMOUNT.toFixed(MAX_AMOUNT_DECIMALS)}`
  if (amount >= COMPACT_FROM) return compactNumber(amount)
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: decimalsFor(amount) }).format(amount)
}
