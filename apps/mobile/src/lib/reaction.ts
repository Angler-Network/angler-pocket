import type { PriceReaction } from '@angler-pocket/shared'

import { formatPrice } from './format'

/** For example "$0.82 at publication, $0.91 now". */
export function formatReactionDetail(reaction: PriceReaction): string {
  return `${formatPrice(reaction.priceAtPublishUsd)} at publication, ${formatPrice(reaction.priceNowUsd)} now`
}
