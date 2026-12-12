import type { StockVenues } from '@angler-pocket/shared'

import type { z } from 'zod'

import type { rwaTickersSchema } from './schemas'

// The stock screen lists this many venues under "Where it trades now".
const TOP_VENUES = 3

/**
 * The venues of an RWA from its tickers, by 24h USD volume. One venue has a row for each pair, so the rows of a venue
 * are added. A stale or anomalous quote is not a venue that the stock trades on now: it counts for nothing.
 */
export function summarizeVenues(tickers: z.infer<typeof rwaTickersSchema>['tickers']): StockVenues {
  const volumeByVenue = new Map<string, { name: string; volumeUsd: number }>()
  for (const { market, converted_volume, is_stale, is_anomaly } of tickers) {
    if (is_stale || is_anomaly) continue
    const venue = volumeByVenue.get(market.identifier) ?? { name: market.name, volumeUsd: 0 }
    venue.volumeUsd += converted_volume.usd ?? 0
    volumeByVenue.set(market.identifier, venue)
  }
  const venues = [...volumeByVenue.values()].sort((a, b) => b.volumeUsd - a.volumeUsd)
  return {
    venueCount: venues.length,
    volume24hUsd: venues.reduce((sum, venue) => sum + venue.volumeUsd, 0),
    top: venues.slice(0, TOP_VENUES),
  }
}
