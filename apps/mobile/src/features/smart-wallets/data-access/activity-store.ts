import AsyncStorage from '@react-native-async-storage/async-storage'

import { smartWallets } from '@/config'

import { type ActivityState, parseActivityState } from '../util/activity-state'

/** What the poll has told the user so far. Rejects when storage cannot be read: a poll that repeats is worse than one that waits. */
export async function loadActivityState(): Promise<ActivityState> {
  return parseActivityState(await AsyncStorage.getItem(smartWallets.activityStorageKey))
}

export async function saveActivityState(state: ActivityState): Promise<void> {
  await AsyncStorage.setItem(smartWallets.activityStorageKey, JSON.stringify(state))
}
