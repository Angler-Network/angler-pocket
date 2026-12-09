import type { TokenizedStock } from '@angler-pocket/shared'

const MULTIPLIER_DIGITS = 4

/** The UI amount multiplier of a stock, for example "x8.0000". */
export function formatMultiplier(multiplier: number): string {
  return `x${multiplier.toFixed(MULTIPLIER_DIGITS)}`
}

/**
 * The multiplier where space is small (a widget row, a notification): "x8 adj." for 8, "x1.0261 adj." for 1.0261, nothing for
 * a stock that is not scaled. The digits are those of the long form, without the zeros at the end.
 */
export function formatScalingCompact(multiplier: number): string | null {
  return multiplier === 1 ? null : `x${Number(multiplier.toFixed(MULTIPLIER_DIGITS))} adj.`
}

/** The line under the price of a scaled stock, for example "x8.0000 adjusted, Token-2022". */
export function formatScalingNote(multiplier: number): string {
  return `${formatMultiplier(multiplier)} adjusted, Token-2022`
}

/** A stock whose onchain price was divided by a multiplier that is not 1; the price shown is not the raw one. */
export function isScaled(token: Pick<TokenizedStock, 'multiplier'>): boolean {
  return token.multiplier !== 1
}

/**
 * The onchain price per raw unit that goes with a displayed price: the displayed price is the onchain one divided by the
 * multiplier, so this is exact for the same moment. The feed's own raw price is from the feed time, not the chart's.
 */
export function rawPriceOf(priceUsd: number | null, multiplier: number): number | null {
  return priceUsd === null ? null : priceUsd * multiplier
}
