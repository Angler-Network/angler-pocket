import AsyncStorage from '@react-native-async-storage/async-storage'

import { following } from '@/config'
import { followedTickersSchema, toggleTicker } from '@/features/after-hours/util/followed-tickers'

/** The followed tickers; saved data that is not a list of tickers reads as none. Rejects when storage cannot be read. */
export async function readFollowedTickers(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(following.storageKey)
  if (raw === null) return []
  try {
    const parsed = followedTickersSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

/** The followed tickers, or none when storage cannot be read: the Follow button must not wait for storage for good. */
export function loadFollowedTickers(): Promise<string[]> {
  return readFollowedTickers().catch(() => [])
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
