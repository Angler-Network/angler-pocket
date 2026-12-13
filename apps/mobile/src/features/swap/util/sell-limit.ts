const STOCK_DECIMALS_SHOWN = 8
// A balance times 10^8 is off by a float error far below one unit (4.35 gives 434999999.99999994). Rounding to this many
// decimals first removes that error and keeps every real fraction of a unit, so the floor cuts only what is not shown.
const FLOAT_ERROR_DECIMALS = 6
// Below the smallest unit a token shows, so the rounding of a float never blocks the whole balance.
const TOLERANCE = 1e-9

/** True when the typed amount is more than the wallet holds. A balance that is not known never blocks. */
export function exceedsBalance(amountText: string, balance: number | null): boolean {
  return balance !== null && Number(amountText) > balance + TOLERANCE
}

/** The balance as the text of an amount, rounded down so it never asks for more than the wallet holds. */
export function maxAmountText(balance: number): string {
  const factor = 10 ** STOCK_DECIMALS_SHOWN
  const units = Math.floor(Number((balance * factor).toFixed(FLOAT_ERROR_DECIMALS)))
  return (units / factor).toFixed(STOCK_DECIMALS_SHOWN).replace(/\.?0+$/, '')
}
