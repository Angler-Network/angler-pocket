import AsyncStorage from '@react-native-async-storage/async-storage'

import { following } from '@/config'
import { followedTickersSchema } from '@/features/after-hours/util/followed-tickers'

/** The followed tickers, or none when nothing valid is saved. */
export async function loadFollowedTickers(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(following.storageKey)
  if (raw === null) return []
  try {
    const parsed = followedTickersSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

export async function saveFollowedTickers(tickers: readonly string[]): Promise<void> {
  await AsyncStorage.setItem(following.storageKey, JSON.stringify(tickers))
}
