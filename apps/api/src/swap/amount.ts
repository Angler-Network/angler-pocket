/** Whole units as the user typed them ("12.5") to the integer of the smallest unit ("12500000"); null when it has too many decimals. */
export function toBaseUnits(amount: string, decimals: number): bigint | null {
  const [whole = '', fraction = ''] = amount.split('.')
  if (fraction.length > decimals) return null
  return BigInt(whole + fraction.padEnd(decimals, '0'))
}

/** The smallest-unit integer in whole units, as a number for display. */
export function fromBaseUnits(amount: bigint | string, decimals: number): number {
  return Number(amount) / 10 ** decimals
}
