import type { PriceReaction } from '@angler-pocket/shared'

import type { PriceSeries } from '../market-types'

const PERCENT = 100

export function computeReaction(
  mint: string,
  priceAtPublish: number | null,
  priceNow: number | null,
): PriceReaction | null {
  if (priceAtPublish === null || priceNow === null) return null
  if (!(priceAtPublish > 0) || !(priceNow > 0)) return null
  return {
    mint,
    priceAtPublishUsd: priceAtPublish,
    priceNowUsd: priceNow,
    changePct: ((priceNow - priceAtPublish) / priceAtPublish) * PERCENT,
  }
}

export function reactionFor(mint: string, series: PriceSeries | null, at: Date): PriceReaction | null {
  return series === null ? null : computeReaction(mint, series.priceAt(at), series.priceNow)
}
