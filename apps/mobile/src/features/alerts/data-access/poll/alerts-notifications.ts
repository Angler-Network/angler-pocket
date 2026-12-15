import type { AfterHoursItem, Alert, EarningsEvent } from '@angler-pocket/shared'
import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'

import { alerts, marketClock } from '@/config'
import { FOREGROUND_ALERT_BEHAVIOR } from '@/features/alerts/util/foreground-behavior'
import { toAfterHoursNotification } from '@/features/alerts/util/notification/after-hours-alert'
import { type FeedRead, makeSnapshot } from '@/features/alerts/util/notification/alert-snapshot'
import { earningsNotificationId, toEarningsNotification } from '@/features/alerts/util/notification/earnings-night'
import { TRADE_ACTIONS } from '@/features/alerts/util/notification/notification-route'
import {
  toNotificationContent,
  toNotificationSubtitle,
  toSummaryContent,
} from '@/features/alerts/util/notification/alert-notification'

import { saveAlertSnapshot } from '../stores/alert-snapshots-store'
import { saveEarningsRecords } from '../stores/earnings-store'

const SUMMARY_IDENTIFIER = 'alerts-summary'

/**
 * Android needs the channel before the permission prompt (Android 13+) and before the first notification. High
 * importance: the alert pops up as a banner over the screen, not only as an icon in the status bar.
 */
async function ensureChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(alerts.channelId, {
    name: alerts.channelName,
    importance: AndroidImportance.HIGH,
  })
}

/** Shows a notification on the alerts channel. The same identifier replaces the notification instead of stacking another. */
export async function scheduleOnAlertsChannel(
  identifier: string,
  content: Notifications.NotificationContentInput,
): Promise<void> {
  await ensureChannel()
  await Notifications.scheduleNotificationAsync({ identifier, content, trigger: { channelId: alerts.channelId } })
}

/** Removes the channel of an older install, which kept its default importance; deleting a channel that is not there does nothing. */
export async function deleteRetiredChannel(): Promise<void> {
  await Notifications.deleteNotificationChannelAsync(alerts.retiredChannelId)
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

/** Whether notifications may be shown now. It never asks. */
export async function notificationsAllowed(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted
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
  const { body, data, title } = toNotificationContent(alert)
  // The news id as identifier: showing the same alert twice replaces it instead of stacking.
  await scheduleOnAlertsChannel(alert.id, { title, body, data, ...toNotificationSubtitle(isTest) })
}

/**
 * An After Hours alert: news about a stock of the user that came out while its exchange was closed. `read` is the feed the
 * alert was made from: its price and stories are kept, so that the story can say later what changed since the alert.
 */
export async function presentAfterHoursAlert(
  item: AfterHoursItem,
  held: boolean,
  reason: string | null,
  read: FeedRead,
  isTest = false,
): Promise<void> {
  // The snapshot is a help for the story screen: it is saved beside the alert, and when storage refuses it the alert still shows.
  const saved = saveAlertSnapshot(makeSnapshot(item, read, new Date())).catch(() => undefined)
  const { body, data, subtitle, title } = toAfterHoursNotification(item, {
    exchangeClock: marketClock,
    isTest,
    marketName: alerts.marketName,
    nowMs: Date.now(),
    reason,
  })
  await scheduleOnAlertsChannel(item.id, {
    title,
    body,
    subtitle,
    data,
    categoryIdentifier: held ? alerts.tradeCategoryId : alerts.buyCategoryId,
  })
  await saved
}

export async function presentSummary(count: number): Promise<void> {
  // One summary at a time: a newer one replaces the older.
  await scheduleOnAlertsChannel(SUMMARY_IDENTIFIER, toSummaryContent(count))
}

/** While the app is open an alert still drops down as a banner. */
export function showAlertsInForeground(): void {
  Notifications.setNotificationHandler({ handleNotification: () => Promise.resolve(FOREGROUND_ALERT_BEHAVIOR) })
}

async function ensureEarningsChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(alerts.earningsChannelId, {
    name: alerts.earningsChannelName,
    // No sound and no pop-up: the notification updates in place on every poll, and an update must not ring again.
    importance: AndroidImportance.LOW,
  })
}

/** The ongoing notification of an earnings night. The same identifier replaces the notification instead of adding one. */
export async function presentEarningsNight(event: EarningsEvent, news: AfterHoursItem | null): Promise<void> {
  await ensureEarningsChannel()
  const { body, data, title } = toEarningsNotification(event, news)
  await Notifications.scheduleNotificationAsync({
    identifier: earningsNotificationId(event.ticker, alerts.earningsIdPrefix),
    content: { title, body, data, sticky: true, autoDismiss: false },
    trigger: { channelId: alerts.earningsChannelId },
  })
}

export async function shownNotificationIds(): Promise<string[]> {
  const shown = await Notifications.getPresentedNotificationsAsync()
  return shown.map((notification) => notification.request.identifier)
}

export async function dismissNotifications(ids: readonly string[]): Promise<void> {
  await Promise.all(ids.map((id) => Notifications.dismissNotificationAsync(id)))
}

/** Removes every earnings notification and forgets the nights, for example when the user turns alerts off. */
export async function dismissEarningsNights(): Promise<void> {
  const ids = (await shownNotificationIds()).filter((id) => id.startsWith(alerts.earningsIdPrefix))
  await dismissNotifications(ids)
  await saveEarningsRecords({})
}
