import type { StockVenues } from '@angler-pocket/shared'

import { formatUsdCompact } from '../../../../lib/format/format'

/** "56 venues · $64.5M in 24h": how widely the stock trades and how much, above the largest venues. */
export function venueSummary({ venueCount, volume24hUsd }: Pick<StockVenues, 'venueCount' | 'volume24hUsd'>): string {
  return `${venueCount} ${venueCount === 1 ? 'venue' : 'venues'} · ${formatUsdCompact(volume24hUsd)} in 24h`
}
