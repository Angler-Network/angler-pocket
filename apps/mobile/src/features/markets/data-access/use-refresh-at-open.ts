import type { MarketState } from '@angler-pocket/shared'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { MARKET_REFRESH_RETRY_MS } from '@/config'
import { refreshDelayMs } from '@/features/markets/util/market-clock'

/**
 * Refetches the feed when the exchange opens, so a user who stays on the screen sees "open" at the bell. `updatedAt`
 * restarts the timer after each answer; a recorded state (`live` false) never moves.
 */
export function useRefreshAtOpen(market: MarketState | null, live: boolean, updatedAt: number): void {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!live || market === null) return
    const delay = refreshDelayMs(market, Date.now(), MARKET_REFRESH_RETRY_MS)
    if (delay === null) return
    const timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: ['after-hours'] }), delay)
    return () => clearTimeout(timer)
    // `updatedAt` is not read: a new answer must restart the timer even when the market object is the same.
  }, [live, market, queryClient, updatedAt])
}
