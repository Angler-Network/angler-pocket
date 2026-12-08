import AsyncStorage from '@react-native-async-storage/async-storage'

import { following } from '@/config'
import { followedTickersSchema, toggleTicker } from '@/features/after-hours/util/followed-tickers'

/** The followed tickers, or none when nothing valid can be read: the Follow button must not wait for storage for good. */
export async function loadFollowedTickers(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(following.storageKey)
    if (raw === null) return []
    const parsed = followedTickersSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

export async function saveFollowedTickers(tickers: readonly string[]): Promise<void> {
  await AsyncStorage.setItem(following.storageKey, JSON.stringify(tickers))
}

// Each toggle reads the saved list, so two taps in a row must not run at the same time and drop one of the tickers.
let queue: Promise<unknown> = Promise.resolve()

/** Adds or removes the ticker after the toggles before it are done; resolves to the saved list. */
export function toggleFollowedTicker(ticker: string): Promise<string[]> {
  const result = queue.then(async () => {
    const next = toggleTicker(await loadFollowedTickers(), ticker)
    await saveFollowedTickers(next)
    return next
  })
  queue = result.catch(() => undefined)
  return result
}
