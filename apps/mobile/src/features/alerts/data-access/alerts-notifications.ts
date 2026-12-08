import type { AfterHoursItem, Alert } from '@angler-pocket/shared'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'

import { alerts } from '@/config'
import { toAfterHoursNotification } from '@/lib/after-hours-alert'
import { TRADE_ACTIONS } from '@/lib/notification-route'
import { testTitle, toNotificationContent, toSummaryContent } from '@/lib/alert-notification'

const SUMMARY_IDENTIFIER = 'alerts-summary'

/** Android needs the channel before the permission prompt (Android 13+) and before the first notification. */
async function ensureChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(alerts.channelId, {
    name: alerts.channelName,
    importance: AndroidImportance.DEFAULT,
  })
}

/**
 * The buttons of an After Hours alert: Buy, and Sell only when the wallet holds the token. Mobile Wallet Adapter needs an
 * activity in the foreground to show the signature, so a button opens the app and the swap screen; a swap cannot be signed
 * from the background. Registered once, when the task module loads.
 */
export async function registerTradeCategories(): Promise<void> {
  const buy = { identifier: TRADE_ACTIONS.buy, buttonTitle: 'Buy', options: { opensAppToForeground: true } }
  const sell = { identifier: TRADE_ACTIONS.sell, buttonTitle: 'Sell', options: { opensAppToForeground: true } }
  await Notifications.setNotificationCategoryAsync(alerts.buyCategoryId, [buy])
  await Notifications.setNotificationCategoryAsync(alerts.tradeCategoryId, [buy, sell])
}

/** Asks for the notification permission when it is not decided yet. True when notifications may be shown. */
export async function requestAlertPermission(): Promise<boolean> {
  await ensureChannel()
  const current = await Notifications.getPermissionsAsync()
  if (current.granted) return true
  if (!current.canAskAgain) return false
  return (await Notifications.requestPermissionsAsync()).granted
}

/** The one path that shows an alert: the background poll and the test button both end here. */
export async function presentAlert(alert: Alert, isTest = false): Promise<void> {
  await ensureChannel()
  const { body, data, title } = toNotificationContent(alert)
  await Notifications.scheduleNotificationAsync({
    // The news id as identifier: showing the same alert twice replaces it instead of stacking.
    identifier: alert.id,
    content: { title: isTest ? testTitle(title) : title, body, data },
    trigger: { channelId: alerts.channelId },
  })
}

/** An After Hours alert: news about a stock of the user that came out while its exchange was closed. */
export async function presentAfterHoursAlert(item: AfterHoursItem, held: boolean, isTest = false): Promise<void> {
  await ensureChannel()
  const { body, data, title } = toAfterHoursNotification(item)
  await Notifications.scheduleNotificationAsync({
    identifier: item.id,
    content: {
      title: isTest ? testTitle(title) : title,
      body,
      data,
      categoryIdentifier: held ? alerts.tradeCategoryId : alerts.buyCategoryId,
    },
    trigger: { channelId: alerts.channelId },
  })
}

export async function presentSummary(count: number): Promise<void> {
  await ensureChannel()
  await Notifications.scheduleNotificationAsync({
    // One summary at a time: a newer one replaces the older.
    identifier: SUMMARY_IDENTIFIER,
    content: toSummaryContent(count),
    trigger: { channelId: alerts.channelId },
  })
}

/** While the app is open the alert still shows as a banner. */
export function showAlertsInForeground(): void {
  Notifications.setNotificationHandler({
    handleNotification: () =>
      Promise.resolve({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  })
}
