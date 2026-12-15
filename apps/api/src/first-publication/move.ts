import type { FirstPublicationMove } from '@angler-pocket/shared'

import { MINUTE_SECONDS, type MinuteCloses } from '../coingecko/market/minute-closes'
import { MS_PER_SECOND } from '../core/time'

const PERCENT = 100

const endOf = (time: number) => new Date((time + MINUTE_SECONDS) * MS_PER_SECOND).toISOString()

/**
 * The move from the first publication to now: 100 x (latest close / close before the publication - 1). Null when a price
 * is not positive, or the latest completed minute is older than the one before the publication (the pool data lags).
 */
export function moveBetween(mint: string, { before, latest }: MinuteCloses): FirstPublicationMove | null {
  if (!(before.close > 0) || !(latest.close > 0) || latest.time < before.time) return null
  return {
    mint,
    changePct: ((latest.close - before.close) / before.close) * PERCENT,
    priceAtFirstUsd: before.close,
    priceNowUsd: latest.close,
    atFirstAt: endOf(before.time),
    nowAt: endOf(latest.time),
  }
}
