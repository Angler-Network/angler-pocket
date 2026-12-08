import { focusManager } from '@tanstack/react-query'
import { useEffect } from 'react'
import { AppState, type AppStateStatus } from 'react-native'

function onAppStateChange(status: AppStateStatus) {
  focusManager.setFocused(status === 'active')
}

/** Tells TanStack Query when the app returns to the foreground, so stale queries refetch there. */
export function useAppFocus() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', onAppStateChange)
    return () => subscription.remove()
  }, [])
}
