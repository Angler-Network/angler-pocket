import type { OhlcvTimeframe } from '@angler-pocket/shared'

/**
 * Keyless Coingecko has coin OHLC, not pool OHLCV. Its candle size follows `days` (30 minutes up to 2 days, 4 hours up
 * to 30 days, 4 days above), so each timeframe reads the series whose size is closest to the live candle size.
 */
export const DEMO_OHLC_SOURCES: Record<OhlcvTimeframe, { days: number; lastCandles?: number }> = {
  '1h': { days: 1, lastCandles: 2 },
  '24h': { days: 1 },
  '7d': { days: 7 },
  '30d': { days: 30 },
  '90d': { days: 90 },
}

export const RECORDED_OHLC_DAYS = [...new Set(Object.values(DEMO_OHLC_SOURCES).map((source) => source.days))]

/** The series that prices a news reaction. */
export const NEWS_PRICE_DAYS = DEMO_OHLC_SOURCES['30d'].days
