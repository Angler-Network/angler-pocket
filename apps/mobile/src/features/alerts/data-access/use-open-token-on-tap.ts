import * as Notifications from 'expo-notifications'
import { useRootNavigationState, useRouter } from 'expo-router'
import { useEffect } from 'react'

import { storyIdFromNotificationData } from '@/lib/after-hours-alert'
import { mintFromNotificationData } from '@/lib/alert-notification'

/**
 * Tapping an alert, with the app open, in the background or closed, opens what it is about: the After Hours story of an
 * After Hours alert, else the token.
 */
export function useOpenTokenOnNotificationTap(): void {
  const router = useRouter()
  const response = Notifications.useLastNotificationResponse()
  // After a cold start from a tap the response is there before the navigator is: a push then fails.
  const navigationReady = useRootNavigationState()?.key != null

  useEffect(() => {
    if (!navigationReady || !response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return
    const data = response.notification.request.content.data ?? {}
    const storyId = storyIdFromNotificationData(data)
    const mint = mintFromNotificationData(data)
    // Without this the same tap would open the same screen again whenever the layout mounts.
    void Notifications.clearLastNotificationResponseAsync()
    if (storyId !== null) router.push({ pathname: '/after-hours/[id]', params: { id: storyId } })
    else if (mint !== null) router.push({ pathname: '/token/[mint]', params: { mint } })
  }, [navigationReady, response, router])
}
