import AsyncStorage from '@react-native-async-storage/async-storage'

import { following } from '@/config'
import { followedTickersSchema, toggleTicker } from '@/features/after-hours/util/followed-tickers'

import { createSerialQueue, readJson } from '../../../platform/storage/json-store'

/** The followed tickers; saved data that is not a list of tickers reads as none. Rejects when storage cannot be read. */
export async function readFollowedTickers(): Promise<string[]> {
  return readJson(following.storageKey, followedTickersSchema, [])
}

/** The followed tickers, or none when storage cannot be read: the Follow button must not wait for storage for good. */
export function loadFollowedTickers(): Promise<string[]> {
  return readFollowedTickers().catch(() => [])
}

async function saveFollowedTickers(tickers: readonly string[]): Promise<void> {
  await AsyncStorage.setItem(following.storageKey, JSON.stringify(tickers))
}

// Each toggle reads the saved list, so two taps in a row must not run at the same time and drop one of the tickers.
const enqueue = createSerialQueue()

/** Adds or removes the ticker after the toggles before it are done; resolves to the saved list. */
export function toggleFollowedTicker(ticker: string): Promise<string[]> {
  return enqueue(async () => {
    const next = toggleTicker(await loadFollowedTickers(), ticker)
    await saveFollowedTickers(next)
    return next
  })
}
