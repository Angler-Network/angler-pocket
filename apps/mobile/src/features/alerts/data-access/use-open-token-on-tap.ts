import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { useEffect } from 'react'

import { mintFromNotificationData } from '@/lib/alert-notification'

/** Tapping an alert, with the app open, in the background or closed, opens the token it is about. */
export function useOpenTokenOnNotificationTap(): void {
  const router = useRouter()
  const response = Notifications.useLastNotificationResponse()

  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return
    const mint = mintFromNotificationData(response.notification.request.content.data ?? {})
    if (mint !== null) router.push({ pathname: '/token/[mint]', params: { mint } })
  }, [response, router])
}
