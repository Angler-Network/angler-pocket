import { useState } from 'react'

/**
 * The spinner of a pull to refresh: it shows for a refresh the user pulled for, until that refresh ends, and not for the
 * refetches the screen does on its own (on focus, at the bell).
 */
export function usePullRefresh(refresh: () => void, isRefreshing: boolean) {
  const [pulled, setPulled] = useState(false)
  const [wasRefreshing, setWasRefreshing] = useState(isRefreshing)
  // The end of a refresh ends the pull; set while rendering, so the spinner never shows for one frame too many.
  if (wasRefreshing !== isRefreshing) {
    setWasRefreshing(isRefreshing)
    if (!isRefreshing) setPulled(false)
  }
  return {
    refreshing: pulled && isRefreshing,
    onRefresh: () => {
      setPulled(true)
      refresh()
    },
  }
}
