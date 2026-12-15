import { formatPercent } from '../../../../lib/format/change'

const BPS_PER_PERCENT = 100

/** The slippage that the minimum received is counted at, as the wallet shows it again before it signs: "0.50%". */
export function slippageText(slippageBps: number): string {
  return formatPercent(slippageBps / BPS_PER_PERCENT)
}

/** How old the quote on screen is and how long it still holds: "Quoted 12 s ago · valid for 18 s", or "Quote expired". */
export function quoteAgeLine(ttlSeconds: number, secondsLeft: number): string {
  if (secondsLeft <= 0) return 'Quote expired. Refresh it before you confirm.'
  const age = Math.min(ttlSeconds, Math.max(0, ttlSeconds - secondsLeft))
  return `Quoted ${age} s ago · valid for ${secondsLeft} s`
}
