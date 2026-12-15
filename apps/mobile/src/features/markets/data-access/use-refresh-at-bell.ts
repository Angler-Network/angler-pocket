import type { MarketState } from '@angler-pocket/shared'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { MARKET_REFRESH_RETRY_MS } from '@/config'
import { refreshDelayMs } from '@/features/after-hours/util/phase/market-clock'

/**
 * Refetches the feed at the next bell, open or close, so a user who stays on the screen sees the new state at once.
 * `updatedAt` restarts the timer after each answer; a recorded state (`live` false) never moves.
 */
export function useRefreshAtBell(market: MarketState | null, live: boolean, updatedAt: number): void {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!live || market === null) return
    const delay = refreshDelayMs(market, Date.now(), MARKET_REFRESH_RETRY_MS)
    const timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: ['after-hours'] }), delay)
    return () => clearTimeout(timer)
    // `updatedAt` is not read: a new answer must restart the timer even when the market object is the same.
  }, [live, market, queryClient, updatedAt])
}
