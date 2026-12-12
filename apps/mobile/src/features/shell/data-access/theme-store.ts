import AsyncStorage from '@react-native-async-storage/async-storage'
import { z } from 'zod'

import { themePreference } from '@/config'

const themeSchema = z.enum(['dark', 'light', 'system'])
export type Theme = z.infer<typeof themeSchema>

/** The saved choice, or the first-run theme when nothing valid is saved. Storage that cannot be read never blocks the app. */
export async function readTheme(): Promise<Theme> {
  try {
    const parsed = themeSchema.safeParse(await AsyncStorage.getItem(themePreference.storageKey))
    return parsed.success ? parsed.data : themePreference.initial
  } catch {
    return themePreference.initial
  }
}

export async function saveTheme(theme: Theme): Promise<void> {
  await AsyncStorage.setItem(themePreference.storageKey, theme)
}
