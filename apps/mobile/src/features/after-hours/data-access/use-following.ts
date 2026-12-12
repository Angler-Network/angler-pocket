import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { askForAlertsOnFirstFollow } from '@/features/alerts/data-access/follow-alerts-prompt'
import { loadFollowedTickers, toggleFollowedTicker } from '@/features/after-hours/data-access/following-store'
import { lightHaptic } from '@/lib/haptics'

const followingKey = ['followed-tickers'] as const

/** The stocks the user follows, by ticker, kept in local storage. */
export function useFollowing() {
  const queryClient = useQueryClient()
  const { data } = useQuery({ queryKey: followingKey, queryFn: loadFollowedTickers, staleTime: Infinity })

  const toggle = useCallback(
    async (ticker: string) => {
      try {
        const next = await toggleFollowedTicker(ticker)
        queryClient.setQueryData(followingKey, next)
        if (!next.includes(ticker)) return
        lightHaptic()
        if (next.length === 1) void askForAlertsOnFirstFollow(ticker)
      } catch {
        // Storage refused the write: the button keeps showing what is saved.
      }
    },
    [queryClient],
  )

  return { followed: data ?? [], loaded: data !== undefined, toggle }
}
