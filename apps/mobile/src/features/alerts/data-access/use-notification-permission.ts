import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { AppState } from 'react-native'

import { notificationsAllowed } from './poll/alerts-notifications'

/**
 * Whether Android lets the app show notifications, read again each time the screen gets focus and the app returns to the
 * foreground: the user can revoke the permission in the system settings at any time. `null` until the first read.
 */
export function useNotificationPermission(): boolean | null {
  const [allowed, setAllowed] = useState<boolean | null>(null)

  useFocusEffect(
    useCallback(() => {
      const read = () => void notificationsAllowed().then(setAllowed, () => undefined)
      read()
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') read()
      })
      return () => subscription.remove()
    }, []),
  )

  return allowed
}
