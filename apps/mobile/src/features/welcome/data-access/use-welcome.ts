import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { readWelcomeSeen, saveWelcomeSeen } from '@/features/welcome/data-access/welcome-store'

const welcomeKey = ['welcome-seen'] as const

/** The welcome screen shows on the first run only. `seen` is undefined until storage answers. */
export function useWelcome() {
  const queryClient = useQueryClient()
  const { data } = useQuery({ queryKey: welcomeKey, queryFn: readWelcomeSeen, staleTime: Infinity })

  const markSeen = useCallback(async () => {
    queryClient.setQueryData(welcomeKey, true)
    await saveWelcomeSeen().catch(() => undefined)
  }, [queryClient])

  return { markSeen, seen: data }
}
