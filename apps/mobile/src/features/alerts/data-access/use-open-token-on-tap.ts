import * as Notifications from 'expo-notifications'
import { useRootNavigationState, useRouter } from 'expo-router'
import { useEffect } from 'react'

import { mintFromNotificationData } from '@/lib/alert-notification'

/** Tapping an alert, with the app open, in the background or closed, opens the token it is about. */
export function useOpenTokenOnNotificationTap(): void {
  const router = useRouter()
  const response = Notifications.useLastNotificationResponse()
  // After a cold start from a tap the response is there before the navigator is: a push then fails.
  const navigationReady = useRootNavigationState()?.key != null

  useEffect(() => {
    if (!navigationReady || !response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return
    const mint = mintFromNotificationData(response.notification.request.content.data ?? {})
    // Without this the same tap would open the token again whenever the layout mounts.
    void Notifications.clearLastNotificationResponseAsync()
    if (mint !== null) router.push({ pathname: '/token/[mint]', params: { mint } })
  }, [navigationReady, response, router])
}
