import type { PriceReaction } from '@angler-pocket/shared'

import type { PriceHistory, TokenInfo } from './market'

const PERCENT = 100

export function computeReaction(priceAtPublish: number | null, priceNow: number | null): PriceReaction | null {
  if (priceAtPublish === null || priceNow === null) return null
  if (!(priceAtPublish > 0) || !(priceNow > 0)) return null
  return {
    priceAtPublishUsd: priceAtPublish,
    priceNowUsd: priceNow,
    changePct: ((priceNow - priceAtPublish) / priceAtPublish) * PERCENT,
  }
}

/** A price failure must not take the news down: the item goes out without a reaction. */
export async function reactionFor(prices: PriceHistory, token: TokenInfo, at: Date): Promise<PriceReaction | null> {
  try {
    const [then, now] = await Promise.all([prices.priceAt(token, at), prices.priceNow(token)])
    return computeReaction(then, now)
  } catch {
    return null
  }
}
