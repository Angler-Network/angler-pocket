import type { ColorProp } from 'react-native-android-widget'

export type WidgetPalette = Record<'card' | 'ink' | 'muted' | 'faint' | 'up' | 'down', ColorProp>

// The tokens of global.css as hex: a home-screen widget is drawn by Android views and cannot read the CSS variables.
// Android shows the light or the dark drawing by the night mode of the system, so both are drawn on every update.
const dark: WidgetPalette = {
  card: '#0E141C',
  ink: '#EEF2F8',
  muted: '#9AA6B6',
  faint: '#76808E',
  up: '#26A69A',
  down: '#EF5350',
}

const light: WidgetPalette = {
  card: '#FFFFFF',
  ink: '#13233A',
  muted: '#4C5A6F',
  faint: '#5C6B7F',
  up: '#0A766C',
  down: '#C42828',
}

export const widgetPalettes: Record<'light' | 'dark', WidgetPalette> = { light, dark }

export const widgetRadius = 20
export const widgetPadding = 14
export const widgetGap = 8
export const widgetCompactPadding = 8
export const widgetCompactGap = 2
