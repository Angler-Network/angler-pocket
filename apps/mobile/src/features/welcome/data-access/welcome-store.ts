import AsyncStorage from '@react-native-async-storage/async-storage'

import { welcome } from '@/config'

/** Whether the welcome screen was dealt with. Storage that cannot be read counts as seen: the app must never wait on it. */
export async function readWelcomeSeen(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(welcome.storageKey)) !== null
  } catch {
    return true
  }
}

export async function saveWelcomeSeen(): Promise<void> {
  await AsyncStorage.setItem(welcome.storageKey, '1')
}
