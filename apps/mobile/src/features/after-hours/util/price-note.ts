import type { TokenizedStock } from '@angler-pocket/shared'

import { formatLiquidity } from '@/features/after-hours/util/format-liquidity'
import { formatScalingNote, isScaled } from '@/lib/multiplier-label'

/**
 * The lines under the price on the story screen. The price is the one of the top pool of the token, the same pool as the chart
 * and every move, not the blended token price of Coingecko, which can differ for a thin token; the reserve of that pool is next
 * to it, and the multiplier when the price was divided by one.
 */
export function formatPriceNote(token: Pick<TokenizedStock, 'liquidityUsd' | 'multiplier'>): string {
  const source =
    token.liquidityUsd === null
      ? 'Top pool price on Solana'
      : `Top pool price on Solana · liquidity ${formatLiquidity(token.liquidityUsd)}`
  return isScaled(token) ? `${source} · ${formatScalingNote(token.multiplier)}` : source
}
