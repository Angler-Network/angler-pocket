import type { OhlcvTimeframe } from '@angler-pocket/shared'

import type { OhlcvQuery } from './client'

export const OHLCV_QUERIES: Record<OhlcvTimeframe, Pick<OhlcvQuery, 'unit' | 'aggregate' | 'limit'>> = {
  '1h': { unit: 'minute', aggregate: 1, limit: 60 },
  '24h': { unit: 'minute', aggregate: 15, limit: 96 },
  '7d': { unit: 'hour', aggregate: 1, limit: 168 },
  '30d': { unit: 'hour', aggregate: 4, limit: 180 },
  '90d': { unit: 'day', aggregate: 1, limit: 90 },
}

const SECONDS_PER_UNIT: Record<OhlcvQuery['unit'], number> = { minute: 60, hour: 3600, day: 86_400 }

/** The length of one candle of a timeframe, in seconds. */
export function candleSeconds(timeframe: OhlcvTimeframe): number {
  const { unit, aggregate } = OHLCV_QUERIES[timeframe]
  return SECONDS_PER_UNIT[unit] * aggregate
}
