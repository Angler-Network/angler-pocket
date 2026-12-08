import AsyncStorage from '@react-native-async-storage/async-storage'

import { widget } from '@/config'
import { type WidgetSnapshot, widgetSnapshotSchema } from '@/features/widget/util/widget-model'

/** The saved snapshot, or null when nothing valid is saved or storage cannot be read. */
export async function loadWidgetSnapshot(): Promise<WidgetSnapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(widget.storageKey)
    if (raw === null) return null
    const parsed = widgetSnapshotSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export async function saveWidgetSnapshot(snapshot: WidgetSnapshot): Promise<void> {
  await AsyncStorage.setItem(widget.storageKey, JSON.stringify(snapshot))
}

/** The mints that the saved snapshot says the wallet holds: no portfolio request. Empty for another wallet or no snapshot. */
export async function loadHeldMints(wallet: string): Promise<ReadonlySet<string>> {
  const snapshot = await loadWidgetSnapshot()
  return new Set(snapshot?.wallet === wallet ? snapshot.heldMints : [])
}
