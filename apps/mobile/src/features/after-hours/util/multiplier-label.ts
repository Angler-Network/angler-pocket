import type { TokenizedStock } from '@angler-pocket/shared'

const MULTIPLIER_DIGITS = 4

/** The UI amount multiplier of a stock, for example "x8.0000". */
export function formatMultiplier(multiplier: number): string {
  return `x${multiplier.toFixed(MULTIPLIER_DIGITS)}`
}

/** The line under the price of a scaled stock, for example "x8.0000 adjusted, Token-2022". */
export function formatScalingNote(multiplier: number): string {
  return `${formatMultiplier(multiplier)} adjusted, Token-2022`
}

/** A stock whose onchain price was divided by a multiplier that is not 1; the price shown is not the raw one. */
export function isScaled(token: Pick<TokenizedStock, 'multiplier'>): boolean {
  return token.multiplier !== 1
}
