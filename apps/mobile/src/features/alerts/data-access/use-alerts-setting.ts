import { useCallback, useState } from 'react'

import { alerts } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { loadHeldMints } from '@/features/widget/data-access/widget-snapshot-store'

import {
  dismissEarningsNights,
  presentAfterHoursAlert,
  presentAlert,
  requestAlertPermission,
} from './alerts-notifications'
import { alertsPollingAvailable, pollEarningsNight, startAlertsPolling, stopAlertsPolling } from './alerts-task'
import { loadAlertsState } from './alerts-store'
import { useAlertsState, usePatchAlertsState } from './use-alerts-state'
import { useNotificationPermission } from './use-notification-permission'

export type AlertsNotice = 'blocked' | 'unavailable' | 'failed' | 'test_sent' | 'test_none'

// Every news item counts for the test, however old: it shows the notification, it does not watch for news.
const FROM_THE_START = new Date(0)

/** The alerts switch and test button of the Settings screen. `wallet` is the active wallet, if any. */
export function useAlertsSetting(wallet: string | null) {
  const { data: state } = useAlertsState()
  const patch = usePatchAlertsState()
  const permitted = useNotificationPermission()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<AlertsNotice | null>(null)

  const run = useCallback(async (task: () => Promise<AlertsNotice | null>) => {
    setBusy(true)
    setNotice(null)
    try {
      setNotice(await task())
    } catch {
      setNotice('failed')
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
        // The test shows how an After Hours alert looks even when no stock is followed yet: the newest story of the feed
        // that came out while its exchange was closed. Without one, it falls back to the newest news of a held token.
        const feed = await apiClient.getAfterHours()
        const story = feed.ok ? feed.data.items.find((item) => item.closedAtPublish) : undefined
        if (story !== undefined) {
          if (!(await requestAlertPermission())) return 'blocked'
          const held = wallet !== null && (await loadHeldMints(wallet)).has(story.token.mint)
          await presentAfterHoursAlert(story, held, true)
          await rememberAlerted(story.id)
          await pollEarningsNight().catch(() => undefined)
          return 'test_sent'
        }
        if (wallet === null) return 'test_none'
        const result = await apiClient.getAlerts(wallet, FROM_THE_START)
        if (!result.ok) return 'failed'
        const [alert] = result.data.items
        if (alert === undefined) return 'test_none'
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
    loaded: state !== undefined,
    notice: notice ?? (blocked ? 'blocked' : null),
    sendTest,
    setEnabled,
  }
}
