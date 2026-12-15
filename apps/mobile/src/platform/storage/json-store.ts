import AsyncStorage from '@react-native-async-storage/async-storage'
import type { z } from 'zod'

/** The saved value, or the fallback when nothing valid is saved. Rejects when storage cannot be read. */
export async function readJson<T>(key: string, schema: z.ZodType<T>, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key)
  if (raw === null) return fallback
  try {
    const parsed = schema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : fallback
  } catch {
    return fallback
  }
}

/** Runs the tasks one after the other, so a task that reads then writes never sees a stale read. A failed task does not stop the next one. */
export function createSerialQueue(): <T>(task: () => Promise<T>) => Promise<T> {
  let queue: Promise<unknown> = Promise.resolve()
  return (task) => {
    const result = queue.then(task)
    queue = result.catch(() => undefined)
    return result
  }
}
