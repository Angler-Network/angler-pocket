import { useEffect, useState } from 'react'
import { Uniwind } from 'uniwind'

import { themePreference } from '@/config'
import { readTheme } from '@/features/shell/data-access/theme-store'

/** Set before the first frame, so a phone in light mode never shows a light screen on a first run. */
export function applyInitialTheme() {
  Uniwind.setTheme(themePreference.initial)
}

/** Applies the theme saved in Settings. `ready` is true once it is in place, so the splash can wait for it. */
export function useSavedTheme() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    void readTheme().then((theme) => {
      if (!active) return
      Uniwind.setTheme(theme)
      setReady(true)
    })
    return () => {
      active = false
    }
  }, [])

  return ready
}
