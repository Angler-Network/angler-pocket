const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const COMPACT_FROM = 1_000_000
const MIN_USD = 0.01

export function formatUsd(value: number): string {
  if (value > 0 && value < MIN_USD) return `<${usd.format(MIN_USD)}`
  return usd.format(value)
}

/** Signed dollar move, for example +$12.30. A move that rounds to zero carries no sign. */
export function formatUsdChange(value: number): string {
  const rounded = Number(value.toFixed(2))
  const formatted = usd.format(Math.abs(rounded))
  if (rounded === 0) return formatted
  return `${rounded > 0 ? '+' : '-'}${formatted}`
}

/** Token amounts keep more decimals when small, so a dust balance does not read as zero. */
export function formatAmount(amount: number): string {
  if (amount >= COMPACT_FROM) {
    return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(amount)
  }
  const maximumFractionDigits = amount >= 1000 ? 0 : amount >= 1 ? 2 : amount >= 0.0001 ? 4 : 8
  return new Intl.NumberFormat('en-US', { maximumFractionDigits }).format(amount)
}
