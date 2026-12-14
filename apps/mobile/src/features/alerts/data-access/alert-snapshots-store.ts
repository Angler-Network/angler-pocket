import AsyncStorage from '@react-native-async-storage/async-storage'

import { alerts } from '@/config'
import {
  type AlertSnapshot,
  type AlertSnapshots,
  alertSnapshotsSchema,
  withSnapshot,
} from '../../../lib/alert-snapshot'

/** The saved snapshots; data that is not valid reads as none. */
export async function readAlertSnapshots(): Promise<AlertSnapshots> {
  const raw = await AsyncStorage.getItem(alerts.snapshotsStorageKey)
  if (raw === null) return {}
  try {
    const parsed = alertSnapshotsSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : {}
  } catch {
    return {}
  }
}

// Each save reads the saved snapshots, so two alerts in a row must not run at the same time and drop one of them.
let queue: Promise<unknown> = Promise.resolve()

/** Saves the snapshot of one alert after the saves before it are done. */
export function saveAlertSnapshot(snapshot: AlertSnapshot): Promise<void> {
  const result = queue.then(async () => {
    const next = withSnapshot(await readAlertSnapshots(), snapshot, alerts.snapshotsKept)
    await AsyncStorage.setItem(alerts.snapshotsStorageKey, JSON.stringify(next))
  })
  queue = result.catch(() => undefined)
  return result
}
