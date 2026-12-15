import { useCallback, useState } from 'react'

import { alerts } from '@/config'
import { loadFollowedTickers } from '@/features/after-hours/data-access/following-store'
import { apiClient } from '@/platform/api/api'
import { pickTestStory } from '@/features/alerts/util/notification/after-hours-alert'
import { loadHeldMints } from '@/features/widget/data-access/widget-snapshot-store'

import {
  dismissEarningsNights,
  presentAfterHoursAlert,
  presentAlert,
  requestAlertPermission,
} from '../../features/alerts/data-access/poll/alerts-notifications'
import {
  alertsPollingAvailable,
  pollEarningsNight,
  startAlertsPolling,
  stopAlertsPolling,
} from '../../background/alerts-task'
import { loadAlertsState } from '../../features/alerts/data-access/stores/alerts-store'
import type { AlertsNotice } from '../../features/alerts/util/follow-notice'
import { useAlertsState, usePatchAlertsState } from '../../features/alerts/data-access/use-alerts-state'
import { useNotificationPermission } from '../../features/alerts/data-access/use-notification-permission'

// Every news item counts for the test, however old: it shows the notification, it does not watch for news.
const FROM_THE_START = new Date(0)

/** The alerts switch and test button of the Settings screen. `wallet` is the active wallet, if any. */
export function useAlertsSetting(wallet: string | null) {
  const { data: state } = useAlertsState()
  const patch = usePatchAlertsState()
  const permitted = useNotificationPermission()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<AlertsNotice | null>(null)

  /** Runs a task, shows what it says and returns it, so a caller can act on the outcome. */
  const run = useCallback(async (task: () => Promise<AlertsNotice | null>): Promise<AlertsNotice | null> => {
    setBusy(true)
    setNotice(null)
    try {
      const outcome = await task()
      setNotice(outcome)
      return outcome
    } catch {
      setNotice('failed')
      return 'failed'
    } finally {
      setBusy(false)
    }
  }, [])

  const setEnabled = useCallback(
    (enabled: boolean) =>
      run(async () => {
        if (!enabled) {
          await stopAlertsPolling()
          await patch({ enabled: false })
          await dismissEarningsNights()
          return null
        }
        if (!(await requestAlertPermission())) return 'blocked'
        // Saving "on" for a task that cannot run would show a switch that does nothing.
        if (!(await alertsPollingAvailable())) return 'unavailable'
        await startAlertsPolling()
        const enabledAt = new Date().toISOString()
        await patch({ enabled: true, wallet, enabledAt, lastCheckedAt: enabledAt, alertedIds: [] })
        // An earnings night that is under way shows now, not at the next poll in up to 15 minutes.
        await pollEarningsNight().catch(() => undefined)
        return null
      }),
    [patch, run, wallet],
  )

  // A test alert is not news: its id is remembered like any alert, so the poll does not show the same story again.
  const rememberAlerted = useCallback(
    async (id: string) => {
      const stored = await loadAlertsState()
      await patch({ alertedIds: [id, ...stored.alertedIds].slice(0, alerts.rememberedIds) })
    },
    [patch],
  )

  const sendTest = useCallback(
    () =>
      run(async () => {
        // The test is the alert the user would get: a story of a followed stock, else of a held one, else the top mover of
        // the feed, with the market state of this moment. Without a feed it falls back to the newest news of a held token.
        const feed = await apiClient.getAfterHours()
        const heldMints = wallet === null ? new Set<string>() : await loadHeldMints(wallet)
        const story = feed.ok ? pickTestStory(feed.data.items, await loadFollowedTickers(), heldMints) : undefined
        if (feed.ok && story !== undefined) {
          if (!(await requestAlertPermission())) return 'blocked'
          await presentAfterHoursAlert(story, heldMints.has(story.token.mint), null, feed.data, true)
          await rememberAlerted(story.id)
          await pollEarningsNight().catch(() => undefined)
          return 'test_sent'
        }
        // An empty answer means no news only when the feed answered; a failed feed is a load that did not work.
        const nothing = feed.ok ? 'test_none' : 'test_unloaded'
        if (wallet === null) return nothing
        const result = await apiClient.getAlerts(wallet, FROM_THE_START)
        if (!result.ok) return 'test_unloaded'
        const [alert] = result.data.items
        if (alert === undefined) return nothing
        if (!(await requestAlertPermission())) return 'blocked'
        await presentAlert(alert, true)
        await rememberAlerted(alert.id)
        return 'test_sent'
      }),
    [rememberAlerted, run, wallet],
  )

  // The saved choice stays "on" while Android blocks the notifications, so the switch returns when the permission does.
  const chosen = state?.enabled ?? false
  const blocked = chosen && permitted === false

  return {
    busy,
    enabled: chosen && !blocked,
    lastCheckedAt: state?.lastCheckedAt ?? null,
    loaded: state !== undefined,
    notice: notice ?? (blocked ? 'blocked' : null),
    sendTest,
    setEnabled,
  }
}
