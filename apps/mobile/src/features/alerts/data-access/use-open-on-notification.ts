import * as Notifications from 'expo-notifications'
import { useRootNavigationState, useRouter } from 'expo-router'
import { useEffect } from 'react'

import { routeForNotification } from '@/features/alerts/util/notification/notification-route'

import { dismissFollowAlertsPrompt } from './follow-alerts-prompt'

/**
 * Tapping an alert or one of its buttons, with the app open, in the background or closed, opens what it is about: the
 * story, the prepared swap of a Buy or Sell button, or the token.
 */
export function useOpenOnNotification(): void {
  const router = useRouter()
  const response = Notifications.useLastNotificationResponse()
  // After a cold start from a tap the response is there before the navigator is: a push then fails.
  const navigationReady = useRootNavigationState()?.key != null

  useEffect(() => {
    if (!navigationReady || !response) return
    const route = routeForNotification(response.actionIdentifier, response.notification.request.content.data ?? {})
    // Without this the same tap would open the same screen again whenever the layout mounts.
    void Notifications.clearLastNotificationResponseAsync()
    if (route === null) return
    // A sheet is a window over the whole app: it would stay on top of the screen that the route opens.
    dismissFollowAlertsPrompt()
    router.push(route)
  }, [navigationReady, response, router])
}
