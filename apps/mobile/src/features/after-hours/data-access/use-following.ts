import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { loadFollowedTickers, toggleFollowedTicker } from '@/features/after-hours/data-access/following-store'

const followingKey = ['followed-tickers'] as const

/** The stocks the user follows, by ticker, kept in local storage. */
export function useFollowing() {
  const queryClient = useQueryClient()
  const { data } = useQuery({ queryKey: followingKey, queryFn: loadFollowedTickers, staleTime: Infinity })

  const toggle = useCallback(
    async (ticker: string) => {
      try {
        queryClient.setQueryData(followingKey, await toggleFollowedTicker(ticker))
      } catch {
        // Storage refused the write: the button keeps showing what is saved.
      }
    },
    [queryClient],
  )

  return { followed: data ?? [], loaded: data !== undefined, toggle }
}
