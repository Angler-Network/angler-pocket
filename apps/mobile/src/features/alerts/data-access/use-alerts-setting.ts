import { useCallback, useEffect, useState } from 'react'

import { apiClient } from '@/features/api/data-access/api'

import { presentAlert, requestAlertPermission } from './alerts-notifications'
import { type AlertsState } from './alerts-state'
import { loadAlertsState, saveAlertsState } from './alerts-store'
import { startAlertsPolling, stopAlertsPolling } from './alerts-task'

export type AlertsNotice = 'blocked' | 'failed' | 'test_sent' | 'test_none'

// Every news item counts for the test, however old: it shows the notification, it does not watch for news.
const FROM_THE_START = new Date(0)

/** The alerts switch and test button of the Settings screen. `wallet` is the one the alerts are for, if any. */
export function useAlertsSetting(wallet: string | null) {
  const [state, setState] = useState<AlertsState | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<AlertsNotice | null>(null)

  useEffect(() => {
    void loadAlertsState().then(setState)
  }, [])

  // The poll runs without the app, so it reads the wallet from storage: keep that one current.
  useEffect(() => {
    if (wallet === null) return
    void loadAlertsState().then((saved) => {
      if (saved.enabled && saved.wallet !== wallet) return saveAlertsState({ ...saved, wallet })
    })
  }, [wallet])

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
        if (state === null) return null
        if (!enabled) {
          const next = { ...state, enabled: false }
          await saveAlertsState(next)
          await stopAlertsPolling()
          setState(next)
          return null
        }
        if (wallet === null || !(await requestAlertPermission())) return 'blocked'
        const enabledAt = new Date().toISOString()
        const next = { enabled: true, wallet, enabledAt, lastCheckedAt: enabledAt, alertedIds: [] }
        await saveAlertsState(next)
        await startAlertsPolling()
        setState(next)
        return null
      }),
    [run, state, wallet],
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
    enabled: state?.enabled ?? false,
    loaded: state !== null,
    notice,
    sendTest,
    setEnabled,
    canEnable: wallet !== null,
  }
}
