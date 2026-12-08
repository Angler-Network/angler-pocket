import * as BackgroundTask from 'expo-background-task'
import * as TaskManager from 'expo-task-manager'

import { alerts } from '@/config'
import { readFollowedTickers } from '@/features/after-hours/data-access/following-store'
import { apiClient } from '@/features/api/data-access/api'
import { loadHeldMints } from '@/features/widget/data-access/widget-snapshot-store'

import { runAlertsPoll } from './alerts-poll'
import { runEarningsPoll } from './earnings-poll'
import {
  dismissNotifications,
  presentAfterHoursAlert,
  presentAlert,
  presentEarningsNight,
  presentSummary,
  registerTradeCategories,
  shownNotificationIds,
  showAlertsInForeground,
} from './alerts-notifications'
import { loadAlertsState, saveAlertsState } from './alerts-store'

/** The earnings night notifications: also run when the user turns alerts on and after the test alert. */
export function pollEarningsNight() {
  return runEarningsPoll({
    load: loadAlertsState,
    fetchFeed: () => apiClient.getAfterHours(),
    loadFollowed: readFollowedTickers,
    loadHeldMints,
    fetchEvents: (tickers) => apiClient.getEarningsEvents(tickers),
    shownIds: shownNotificationIds,
    present: presentEarningsNight,
    dismiss: dismissNotifications,
    maxTickers: alerts.earningsMaxTickers,
    idPrefix: alerts.earningsIdPrefix,
  })
}

// Defined at module load, and this module is imported by index.js: a poll that wakes the app without a UI needs it.
TaskManager.defineTask(alerts.taskName, async () => {
  try {
    const outcome = await runAlertsPoll({
      now: () => new Date(),
      load: loadAlertsState,
      save: saveAlertsState,
      fetchAlerts: (wallet, since) => apiClient.getAlerts(wallet, since),
      present: presentAlert,
      presentSummary,
      limits: alerts,
      afterHours: {
        fetchFeed: () => apiClient.getAfterHours(),
        loadFollowed: readFollowedTickers,
        loadHeldMints,
        present: presentAfterHoursAlert,
      },
    })
    const earnings = await pollEarningsNight()
    return outcome === 'failed' || earnings === 'failed'
      ? BackgroundTask.BackgroundTaskResult.Failed
      : BackgroundTask.BackgroundTaskResult.Success
  } catch (error) {
    console.warn('alerts poll failed', error instanceof Error ? error.message : 'unknown error')
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

showAlertsInForeground()
void registerTradeCategories().catch((error: unknown) => {
  console.warn('notification buttons not registered', error instanceof Error ? error.message : 'unknown error')
})

/** False when the phone does not run background work for the app, for example in a battery restriction. */
export async function alertsPollingAvailable(): Promise<boolean> {
  return (await BackgroundTask.getStatusAsync()) === BackgroundTask.BackgroundTaskStatus.Available
}

export function startAlertsPolling(): Promise<void> {
  return BackgroundTask.registerTaskAsync(alerts.taskName, { minimumInterval: alerts.pollMinutes })
}

export function stopAlertsPolling(): Promise<void> {
  return BackgroundTask.unregisterTaskAsync(alerts.taskName)
}
