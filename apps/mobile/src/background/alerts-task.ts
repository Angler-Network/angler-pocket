import * as BackgroundTask from 'expo-background-task'
import * as TaskManager from 'expo-task-manager'

import { EARNINGS_TICKERS_MAX } from '@angler-pocket/shared'

import { alerts } from '@/config'
import { readFollowedTickers } from '@/features/after-hours/data-access/following-store'
import { apiClient } from '@/platform/api/api'
import { pollSmartWallets } from '@/features/smart-wallets/data-access/smart-wallets-task'
import { loadHeldMints } from '@/features/widget/data-access/widget-snapshot-store'

import { readAlertRules } from '../features/alerts/data-access/stores/alert-rules-store'
import { runAlertsPoll } from '../features/alerts/data-access/poll/alerts-poll'
import { expireEarningsNights, runEarningsPoll } from '../features/alerts/data-access/poll/earnings-poll'
import type { PollOutcome } from '../features/alerts/data-access/poll/poll-common'
import {
  deleteRetiredChannel,
  dismissNotifications,
  presentAfterHoursAlert,
  presentAlert,
  presentEarningsNight,
  presentSummary,
  registerTradeCategories,
  shownNotificationIds,
  showAlertsInForeground,
} from '../features/alerts/data-access/poll/alerts-notifications'
import { loadAlertsState, saveAlertsState } from '../features/alerts/data-access/stores/alerts-store'
import {
  loadEarningsRecords,
  loadRunningNightTickers,
  saveEarningsRecords,
} from '../features/alerts/data-access/stores/earnings-store'

const earningsClock = {
  now: () => new Date(),
  loadRecords: loadEarningsRecords,
  saveRecords: saveEarningsRecords,
  dismiss: dismissNotifications,
  idPrefix: alerts.earningsIdPrefix,
}

/** The earnings night notifications: also run when the user turns alerts on and after the test alert. */
export function pollEarningsNight() {
  return runEarningsPoll({
    ...earningsClock,
    load: loadAlertsState,
    fetchFeed: () => apiClient.getAfterHours(),
    loadFollowed: readFollowedTickers,
    loadHeldMints,
    fetchEvents: (tickers) => apiClient.getEarningsEvents(tickers),
    shownIds: shownNotificationIds,
    present: presentEarningsNight,
    maxTickers: EARNINGS_TICKERS_MAX,
    recordedAfterMs: alerts.earningsRecordedAfterMs,
  })
}

/** Ends the nights that are over by the clock, with no request; for the moment the app comes to the foreground. */
export function expireEarningsNightsNow() {
  return expireEarningsNights(earningsClock)
}

/** Each step of a poll is settled on its own: one that throws must not take the other down with it. */
async function settle(name: string, step: () => Promise<PollOutcome>): Promise<PollOutcome> {
  try {
    return await step()
  } catch (error) {
    console.warn(`${name} failed`, error instanceof Error ? error.message : 'unknown error')
    return 'failed'
  }
}

const pollAlerts = () =>
  runAlertsPoll({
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
      loadRules: readAlertRules,
      loadHeldMints,
      loadNightTickers: () => loadRunningNightTickers(new Date()),
      present: presentAfterHoursAlert,
    },
  })

// Defined at module load, and this module is imported by index.js: a poll that wakes the app without a UI needs it.
TaskManager.defineTask(alerts.taskName, async () => {
  // The earnings night goes first: the stories of a company with a night are left to its notification.
  const earnings = await settle('earnings night', pollEarningsNight)
  const news = await settle('alerts poll', pollAlerts)
  const wallets = await settle('smart wallets', pollSmartWallets)
  return earnings === 'failed' || news === 'failed' || wallets === 'failed'
    ? BackgroundTask.BackgroundTaskResult.Failed
    : BackgroundTask.BackgroundTaskResult.Success
})

showAlertsInForeground()
void registerTradeCategories().catch((error: unknown) => {
  console.warn('notification buttons not registered', error instanceof Error ? error.message : 'unknown error')
})
void deleteRetiredChannel().catch((error: unknown) => {
  console.warn('old notification channel not deleted', error instanceof Error ? error.message : 'unknown error')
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
