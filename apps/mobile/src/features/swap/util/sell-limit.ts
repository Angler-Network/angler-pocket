const STOCK_DECIMALS_SHOWN = 8
// Below the smallest unit a token shows, so the rounding of a float never blocks the whole balance.
const TOLERANCE = 1e-9

/** True when the typed amount is more than the wallet holds. A balance that is not known never blocks. */
export function exceedsBalance(amountText: string, balance: number | null): boolean {
  return balance !== null && Number(amountText) > balance + TOLERANCE
}

/** The balance as the text of an amount, rounded down so it never asks for more than the wallet holds. */
export function maxAmountText(balance: number): string {
  const factor = 10 ** STOCK_DECIMALS_SHOWN
  return (Math.floor(balance * factor) / factor).toFixed(STOCK_DECIMALS_SHOWN).replace(/\.?0+$/, '')
}
