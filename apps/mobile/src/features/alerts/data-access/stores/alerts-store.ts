import AsyncStorage from '@react-native-async-storage/async-storage'

import { alerts } from '@/config'

import { readJson } from '../../../../platform/storage/json-store'

import { type AlertsState, alertsStateSchema, initialAlertsState } from './alerts-state'

/** The saved state, or the initial one when nothing valid is saved. */
export async function loadAlertsState(): Promise<AlertsState> {
  return readJson(alerts.storageKey, alertsStateSchema, initialAlertsState)
}

export async function saveAlertsState(state: AlertsState): Promise<void> {
  await AsyncStorage.setItem(alerts.storageKey, JSON.stringify(state))
}
