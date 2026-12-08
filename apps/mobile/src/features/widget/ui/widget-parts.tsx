// The widget library calls these components as plain functions, outside a render: the React Compiler's memo cache would throw there and leave the widget blank.
'use no memo'

import type { ReactNode } from 'react'
import { FlexWidget, TextWidget } from 'react-native-android-widget'

import { type ChangeDirection, formatChange, getChangeDirection } from '@/lib/change'

import { widgetGap, widgetPadding, widgetRadius, widgetTheme } from './widget-theme'

type ThemeColor = (typeof widgetTheme)[keyof typeof widgetTheme]

export const widgetFrame = {
  width: 'match_parent',
  height: 'match_parent',
  backgroundColor: widgetTheme.card,
  borderRadius: widgetRadius,
  padding: widgetPadding,
  flexDirection: 'column',
  justifyContent: 'flex-start',
  flexGap: widgetGap,
} as const

const toneColor: Record<ChangeDirection, ThemeColor> = {
  up: widgetTheme.up,
  down: widgetTheme.down,
  flat: widgetTheme.muted,
}

/** The change in percent in the up or down color, as the app shows it. */
export function WidgetChange({ percent, size }: { percent: number; size: number }) {
  return (
    <TextWidget
      style={{ color: toneColor[getChangeDirection(percent)], fontSize: size, fontWeight: '600' }}
      text={formatChange(percent)}
    />
  )
}

export function WidgetLabel({
  text,
  size = 12,
  color = widgetTheme.muted,
}: {
  text: string
  size?: number
  color?: ThemeColor
}) {
  return <TextWidget style={{ color, fontSize: size }} text={text} />
}

/** The attribution that Coingecko asks for wherever its data is shown. */
export function WidgetAttribution({ note }: { note?: string }) {
  return (
    <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
      <WidgetLabel color={widgetTheme.faint} size={10} text="Powered by CoinGecko API" />
      {note ? <WidgetLabel color={widgetTheme.faint} size={10} text={note} /> : null}
    </FlexWidget>
  )
}

/** The title of a widget, and the `Demo data` label on the right when the snapshot is recorded. */
export function WidgetHeader({ children, demo }: { children: ReactNode; demo: boolean }) {
  return (
    <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
      {children}
      {demo ? <WidgetLabel color={widgetTheme.brand} text="Demo data" /> : null}
    </FlexWidget>
  )
}
