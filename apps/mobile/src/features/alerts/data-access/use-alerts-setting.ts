import { useCallback, useState } from 'react'

import { apiClient } from '@/features/api/data-access/api'

import { presentAlert, requestAlertPermission } from './alerts-notifications'
import { alertsPollingAvailable, startAlertsPolling, stopAlertsPolling } from './alerts-task'
import { useAlertsState, usePatchAlertsState } from './use-alerts-state'

export type AlertsNotice = 'blocked' | 'unavailable' | 'failed' | 'test_sent' | 'test_none'

// Every news item counts for the test, however old: it shows the notification, it does not watch for news.
const FROM_THE_START = new Date(0)

/** The alerts switch and test button of the Settings screen. `wallet` is the active wallet, if any. */
export function useAlertsSetting(wallet: string | null) {
  const { data: state } = useAlertsState()
  const patch = usePatchAlertsState()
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
          return null
        }
        if (wallet === null || !(await requestAlertPermission())) return 'blocked'
        // Saving "on" for a task that cannot run would show a switch that does nothing.
        if (!(await alertsPollingAvailable())) return 'unavailable'
        await startAlertsPolling()
        const enabledAt = new Date().toISOString()
        await patch({ enabled: true, wallet, enabledAt, lastCheckedAt: enabledAt, alertedIds: [] })
        return null
      }),
    [patch, run, wallet],
  )

  const sendTest = useCallback(
    () =>
      run(async () => {
        if (wallet === null) return 'blocked'
        const result = await apiClient.getAlerts(wallet, FROM_THE_START)
        if (!result.ok) return 'failed'
        const [alert] = result.data.items
        if (alert === undefined) return 'test_none'
        if (!(await requestAlertPermission())) return 'blocked'
        await presentAlert(alert)
        return 'test_sent'
      }),
    [run, wallet],
  )

  return {
    busy,
    canEnable: wallet !== null,
    enabled: state?.enabled ?? false,
    loaded: state !== undefined,
    notice,
    sendTest,
    setEnabled,
  }
}
