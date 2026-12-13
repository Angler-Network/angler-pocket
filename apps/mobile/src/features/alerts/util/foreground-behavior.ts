import type { NotificationBehavior } from 'expo-notifications'

/**
 * What an alert does when it arrives while the app is open: it drops down as a banner and stays in the list. On Android a
 * notification without sound never drops down, whatever its priority, so the sound stays on; the alerts channel plays
 * it, and the earnings channel has none.
 */
export const FOREGROUND_ALERT_BEHAVIOR: NotificationBehavior = {
  shouldShowBanner: true,
  shouldShowList: true,
  shouldPlaySound: true,
  shouldSetBadge: false,
}
