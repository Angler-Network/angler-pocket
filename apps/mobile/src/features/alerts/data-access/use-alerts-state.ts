import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useFocusEffect } from 'expo-router'
import { useCallback } from 'react'

import type { AlertsState } from './stores/alerts-state'
import { loadAlertsState, saveAlertsState } from './stores/alerts-store'

const alertsStateKey = ['alerts-state'] as const

/** The saved alerts state, shared by the Settings screen and the wallet sync. */
export function useAlertsState() {
  return useQuery({ queryKey: alertsStateKey, queryFn: loadAlertsState, staleTime: Infinity })
}

/**
 * Changes some fields of the saved state. It starts from what is in storage, not from the screen's copy: the
 * background task writes the last check and the alerted ids while the app runs.
 */
export function usePatchAlertsState() {
  const queryClient = useQueryClient()

  return useCallback(
    async (patch: Partial<AlertsState>) => {
      const next = { ...(await loadAlertsState()), ...patch }
      await saveAlertsState(next)
      queryClient.setQueryData(alertsStateKey, next)
    },
    [queryClient],
  )
}

/** The background task writes the last check while the app is away: read it again each time the screen gets focus. */
export function useRefreshAlertsStateOnFocus() {
  const queryClient = useQueryClient()
  useFocusEffect(
    useCallback(() => {
      void queryClient.invalidateQueries({ queryKey: alertsStateKey })
    }, [queryClient]),
  )
}
