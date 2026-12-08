import { type QueryKey, useQueryClient } from '@tanstack/react-query'
import { useFocusEffect } from 'expo-router'
import { useCallback, useRef } from 'react'

/**
 * Tabs stay mounted, so a screen that is shown again would keep its first answer. This refetches the active stale
 * queries under `queryKeys` each time the screen gains focus; the first focus is the mount, which already fetches.
 * `queryKeys` must be a constant.
 */
export function useRefreshOnFocus(queryKeys: readonly QueryKey[]) {
  const queryClient = useQueryClient()
  const mounted = useRef(false)

  useFocusEffect(
    useCallback(() => {
      if (!mounted.current) {
        mounted.current = true
        return
      }
      for (const queryKey of queryKeys) {
        void queryClient.refetchQueries({ queryKey, stale: true, type: 'active' }, { cancelRefetch: false })
      }
    }, [queryClient, queryKeys]),
  )
}
