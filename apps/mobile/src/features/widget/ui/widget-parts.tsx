// The widget library calls these components as plain functions, outside a render: the React Compiler's memo cache would throw there and leave the widget blank.
'use no memo'

import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget'

import { type ChangeDirection, formatChange, getChangeDirection } from '@/lib/change'
import { UNPRICED } from '@/lib/format'

import {
  widgetCompactGap,
  widgetCompactPadding,
  widgetGap,
  widgetPadding,
  widgetRadius,
  widgetTheme,
} from './widget-theme'

type ThemeColor = (typeof widgetTheme)[keyof typeof widgetTheme]

/** The box of a widget: `compact` for a 4x1 strip, which has no room for the padding of a 4x2. */
export function widgetFrame(compact = false) {
  return {
    width: 'match_parent',
    height: 'match_parent',
    backgroundColor: widgetTheme.card,
    borderRadius: widgetRadius,
    padding: compact ? widgetCompactPadding : widgetPadding,
    flexDirection: 'column',
    justifyContent: 'space-between',
    flexGap: compact ? widgetCompactGap : widgetGap,
  } as const
}

const toneColor: Record<ChangeDirection, ThemeColor> = {
  up: widgetTheme.up,
  down: widgetTheme.down,
  flat: widgetTheme.muted,
}

const ICON_SIZE = 16

// Feather "moon" and "sun", drawn as strokes in the muted color.
const icons = {
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>',
}

export function WidgetIcon({ name }: { name: keyof typeof icons }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${widgetTheme.muted}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
  return <SvgWidget style={{ width: ICON_SIZE, height: ICON_SIZE }} svg={svg} />
}

/** The change in percent in the up or down color, as the app shows it. */
export function WidgetChange({ percent, size, width }: { percent: number; size: number; width?: number }) {
  return (
    <TextWidget
      style={{
        color: toneColor[getChangeDirection(percent)],
        fontSize: size,
        fontWeight: '600',
        ...(width === undefined ? {} : { width, textAlign: 'right' }),
      }}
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

const ROW_FONT = 16
const NOTE_FONT = 11
const PRICE_WIDTH = 92
const CHANGE_WIDTH = 72

type WidgetQuoteRowProps = {
  label: string
  /** Already formatted; the dash of an unknown price. */
  value: string
  percent: number | null
  /** A deep link that opens the app on this row. */
  uri?: string
  /** A short muted note after the name, for example "open +1.8%". */
  note?: string | null
}

/** One line of a widget: a name on the left, a value and a move on the right, in columns of one width so the rows line up. */
export function WidgetQuoteRow({ label, note, percent, uri, value }: WidgetQuoteRowProps) {
  return (
    <FlexWidget
      clickAction={uri === undefined ? 'OPEN_APP' : 'OPEN_URI'}
      clickActionData={uri === undefined ? undefined : { uri }}
      style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: 'match_parent' }}
    >
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: 6 }}>
        <TextWidget style={{ color: widgetTheme.ink, fontSize: ROW_FONT, fontWeight: '600' }} text={label} />
        {note ? <TextWidget style={{ color: widgetTheme.muted, fontSize: NOTE_FONT }} text={note} /> : null}
      </FlexWidget>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TextWidget
          style={{ color: widgetTheme.ink, fontSize: ROW_FONT, width: PRICE_WIDTH, textAlign: 'right' }}
          text={value}
        />
        {percent === null ? (
          <TextWidget
            style={{ color: widgetTheme.muted, fontSize: ROW_FONT, width: CHANGE_WIDTH, textAlign: 'right' }}
            text={UNPRICED}
          />
        ) : (
          <WidgetChange percent={percent} size={ROW_FONT} width={CHANGE_WIDTH} />
        )}
      </FlexWidget>
    </FlexWidget>
  )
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
