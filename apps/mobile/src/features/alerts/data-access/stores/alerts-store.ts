import AsyncStorage from '@react-native-async-storage/async-storage'

import { alerts } from '@/config'

import { type AlertsState, alertsStateSchema, initialAlertsState } from './alerts-state'

/** The saved state, or the initial one when nothing valid is saved. */
export async function loadAlertsState(): Promise<AlertsState> {
  const raw = await AsyncStorage.getItem(alerts.storageKey)
  if (raw === null) return initialAlertsState
  try {
    const parsed = alertsStateSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : initialAlertsState
  } catch {
    return initialAlertsState
  }
}

export async function saveAlertsState(state: AlertsState): Promise<void> {
  await AsyncStorage.setItem(alerts.storageKey, JSON.stringify(state))
}
