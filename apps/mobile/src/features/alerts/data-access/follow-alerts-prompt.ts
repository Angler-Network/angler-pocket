import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSyncExternalStore } from 'react'

import { following } from '@/config'

import { loadAlertsState } from './stores/alerts-store'

let asking: string | null = null
const listeners = new Set<() => void>()

function set(ticker: string | null): void {
  asking = ticker
  for (const listener of listeners) listener()
}

/** Closes the question or the sample offer, whichever is open; a route that opens another screen calls it first. */
export function dismissFollowAlertsPrompt(): void {
  set(null)
}

/** The ticker whose Follow is asking for alerts; null while no question is open. */
export function useFollowAlertsPrompt(): { ticker: string | null; close: () => void } {
  const ticker = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    () => asking,
  )
  return { ticker, close: dismissFollowAlertsPrompt }
}

/**
 * Opens the question "Get an alert when NVDA news breaks after hours?" the first time the user follows a stock, unless
 * alerts are on already. It is asked once: a user who said "Not now" is not asked again at the next Follow.
 */
export async function askForAlertsOnFirstFollow(ticker: string): Promise<void> {
  try {
    if ((await AsyncStorage.getItem(following.alertsPromptKey)) !== null) return
    if ((await loadAlertsState()).enabled) return
    await AsyncStorage.setItem(following.alertsPromptKey, new Date().toISOString())
    set(ticker)
  } catch {
    // Storage refused: no question is better than one that repeats.
  }
}
