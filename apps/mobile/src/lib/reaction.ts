import type { PriceReaction } from '@angler-pocket/shared'

import { formatUsd } from './format'

/** For example "$0.82 at publication, $0.91 now". */
export function formatReactionDetail(reaction: PriceReaction): string {
  return `${formatUsd(reaction.priceAtPublishUsd)} at publication, ${formatUsd(reaction.priceNowUsd)} now`
}
