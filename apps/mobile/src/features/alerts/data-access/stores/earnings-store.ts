import AsyncStorage from '@react-native-async-storage/async-storage'

import { alerts } from '@/config'
import { type EarningsRecords, earningsRecordsSchema, splitExpired } from '../../util/notification/earnings-night'

/** The nights that the app has shown; nothing valid saved reads as none. Rejects when storage cannot be read. */
export async function loadEarningsRecords(): Promise<EarningsRecords> {
  const raw = await AsyncStorage.getItem(alerts.earningsStorageKey)
  if (raw === null) return {}
  try {
    const parsed = earningsRecordsSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : {}
  } catch {
    return {}
  }
}

export async function saveEarningsRecords(records: EarningsRecords): Promise<void> {
  await AsyncStorage.setItem(alerts.earningsStorageKey, JSON.stringify(records))
}

/** The tickers that have a night under way, shown or swiped away: their news is in that notification, not in a second alert. */
export async function loadRunningNightTickers(now: Date): Promise<ReadonlySet<string>> {
  return new Set(Object.keys(splitExpired(await loadEarningsRecords(), now).running))
}
