import AsyncStorage from '@react-native-async-storage/async-storage'

import { signIn } from '@/config'

/** The address that signed in, or null when none did or storage cannot be read. */
export async function readSignedInWallet(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(signIn.walletStorageKey)
  } catch {
    return null
  }
}

export async function saveSignedInWallet(address: string): Promise<void> {
  await AsyncStorage.setItem(signIn.walletStorageKey, address)
}

export async function clearSignedInWallet(): Promise<void> {
  await AsyncStorage.removeItem(signIn.walletStorageKey)
}
