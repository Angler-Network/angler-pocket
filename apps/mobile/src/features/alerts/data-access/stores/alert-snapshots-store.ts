import AsyncStorage from '@react-native-async-storage/async-storage'

import { alerts } from '@/config'
import {
  type AlertSnapshot,
  type AlertSnapshots,
  alertSnapshotSchema,
  withSnapshot,
} from '../../util/notification/alert-snapshot'

/** The saved snapshots; an entry that is not valid reads as none, and the others stay. */
export async function readAlertSnapshots(): Promise<AlertSnapshots> {
  const raw = await AsyncStorage.getItem(alerts.snapshotsStorageKey)
  if (raw === null) return {}
  try {
    const entries: unknown = JSON.parse(raw)
    if (typeof entries !== 'object' || entries === null) return {}
    const valid = Object.values(entries).flatMap((entry) => {
      const parsed = alertSnapshotSchema.safeParse(entry)
      return parsed.success ? [parsed.data] : []
    })
    return Object.fromEntries(valid.map((snapshot) => [snapshot.storyId, snapshot]))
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
