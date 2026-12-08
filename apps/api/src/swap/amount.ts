/** Whole units as the user typed them ("12.5") to the integer of the smallest unit ("12500000"); null when it has too many decimals. */
export function toBaseUnits(amount: string, decimals: number): bigint | null {
  const [whole = '', fraction = ''] = amount.split('.')
  if (fraction.length > decimals) return null
  return BigInt(whole + fraction.padEnd(decimals, '0'))
}

/** A decimal string such as "1.0028" as a fraction, so that the arithmetic with it stays exact. */
function asFraction(decimal: string): { numerator: bigint; denominator: bigint } {
  const [whole = '', fraction = ''] = decimal.split('.')
  return { numerator: BigInt(whole + fraction), denominator: 10n ** BigInt(fraction.length) }
}

/**
 * The raw token amount for an amount in the units a wallet shows. A token with a scaled UI amount (the xStocks) shows
 * `raw x multiplier / 10^decimals`; for every other token the multiplier is "1". Rounded down, so a balance that is
 * shown is never asked for more than it holds. Null when the amount has too many decimals.
 */
export function toRawUnits(amount: string, decimals: number, multiplier: string): bigint | null {
  const shown = toBaseUnits(amount, decimals)
  if (shown === null) return null
  const { denominator, numerator } = asFraction(multiplier)
  return (shown * denominator) / numerator
}

/** A raw token amount in the units a wallet shows, as a number for display. */
export function fromRawUnits(raw: bigint | string, decimals: number, multiplier: string): number {
  return (Number(raw) * Number(multiplier)) / 10 ** decimals
}
