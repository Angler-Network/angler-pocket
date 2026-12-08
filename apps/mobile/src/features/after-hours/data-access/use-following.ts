import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { loadFollowedTickers, saveFollowedTickers } from '@/features/after-hours/data-access/following-store'
import { toggleTicker } from '@/features/after-hours/util/followed-tickers'

const followingKey = ['followed-tickers'] as const

/** The stocks the user follows, by ticker, kept in local storage. */
export function useFollowing() {
  const queryClient = useQueryClient()
  const { data } = useQuery({ queryKey: followingKey, queryFn: loadFollowedTickers, staleTime: Infinity })

  // It starts from what is in storage, so two quick taps on different stocks do not undo each other.
  const toggle = useCallback(
    async (ticker: string) => {
      const next = toggleTicker(await loadFollowedTickers(), ticker)
      await saveFollowedTickers(next)
      queryClient.setQueryData(followingKey, next)
    },
    [queryClient],
  )

  return { followed: data ?? [], loaded: data !== undefined, toggle }
}
