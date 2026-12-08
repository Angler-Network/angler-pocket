import type { PriceReaction } from '@angler-pocket/shared'

import { formatPrice } from './format'

/** For example "$0.82 at publication, $0.91 now", or "SOL: $0.82 at ..." when the token is named. */
export function formatReactionDetail(reaction: PriceReaction, symbol?: string): string {
  const detail = `${formatPrice(reaction.priceAtPublishUsd)} at publication, ${formatPrice(reaction.priceNowUsd)} now`
  return symbol ? `${symbol}: ${detail}` : detail
}
