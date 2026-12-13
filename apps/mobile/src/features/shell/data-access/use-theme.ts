import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'
import { Uniwind, useCSSVariable, useUniwind } from 'uniwind'

import { fonts } from '@/config'
import { saveTheme, type Theme } from '@/features/shell/data-access/theme-store'

type ThemeOption = { label: string; name: Theme }

const themes: ThemeOption[] = [
  { label: 'Dark', name: 'dark' },
  { label: 'Light', name: 'light' },
  { label: 'System', name: 'system' },
]

// Colors for props that cannot take a className (navigation, icons). The values come from the tokens in global.css.
export interface UseThemeResult {
  /** Angler Navy: the icon of the selected tab, as in the Angler Trade tab bar. */
  accentColor: string
  activeTheme: Theme
  backgroundColor: string
  cardColor: string
  foregroundColor: string
  hairlineColor: string
  isLight: boolean
  mutedColor: string
  navigationHeaderOptions: {
    headerShadowVisible: false
    headerStyle: { backgroundColor: string }
    headerTintColor: string
    headerTitleAlign: 'left'
    headerTitleStyle: { color: string; fontFamily: string }
  }
  theme: 'dark' | 'light'
  themes: ThemeOption[]
}

export function setTheme(theme: Theme) {
  Uniwind.setTheme(theme)
  void saveTheme(theme).catch(() => undefined)
}

function asColor(value: string | number | undefined): string {
  return typeof value === 'string' ? value : 'transparent'
}

export function useTheme(): UseThemeResult {
  const { hasAdaptiveThemes, theme } = useUniwind()
  const backgroundColor = asColor(useCSSVariable('--color-app-panel'))
  const cardColor = asColor(useCSSVariable('--color-app-card'))
  const foregroundColor = asColor(useCSSVariable('--color-app-ink'))
  const hairlineColor = asColor(useCSSVariable('--color-app-hairline'))
  const mutedColor = asColor(useCSSVariable('--color-app-muted'))
  const accentColor = asColor(useCSSVariable('--color-app-accent'))

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(backgroundColor).catch(() => undefined)
  }, [backgroundColor])

  return {
    accentColor,
    activeTheme: hasAdaptiveThemes ? 'system' : theme,
    backgroundColor,
    cardColor,
    foregroundColor,
    hairlineColor,
    isLight: theme === 'light',
    mutedColor,
    navigationHeaderOptions: {
      headerShadowVisible: false,
      headerStyle: { backgroundColor },
      headerTintColor: foregroundColor,
      headerTitleAlign: 'left',
      headerTitleStyle: { color: foregroundColor, fontFamily: fonts.semibold },
    },
    theme,
    themes,
  }
}
