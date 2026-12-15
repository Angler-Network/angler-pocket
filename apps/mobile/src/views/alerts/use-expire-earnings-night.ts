import { useEffect } from 'react'
import { AppState } from 'react-native'

import { expireEarningsNightsNow } from '../../background/alerts-task'

/** An earnings night ends at its time, also when no poll has run: when the app opens or comes back, the over ones go. */
export function useExpireEarningsNight(): void {
  useEffect(() => {
    const expire = () => void expireEarningsNightsNow().catch(() => undefined)
    expire()
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') expire()
    })
    return () => subscription.remove()
  }, [])
}
