import type { MarketState } from '@angler-pocket/shared'

import { MARKET_CLOCK_MS } from '@/config'
import { useApiHealth } from '@/features/api/data-access/use-api-health'
import { isMarketOpenAt } from '@/features/markets/util/market-phase'
import { useNow } from '@/features/shell/data-access/use-now'

/**
 * Whether the exchange trades now, on the clock the Markets header ticks with: a state read before the bell turns at the
 * bell. Recorded data (demo mode) keeps the state of its recording.
 */
export function useMarketOpen(market: MarketState): boolean {
  const now = useNow(MARKET_CLOCK_MS)
  const demo = useApiHealth().data?.demo === true
  return demo ? market.isOpen : isMarketOpenAt(market, now)
}
