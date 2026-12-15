// The widget library calls these components as plain functions, outside a render: the React Compiler's memo cache would throw there and leave the widget blank.
'use no memo'

import { FlexWidget, TextWidget } from 'react-native-android-widget'

import { links } from '@/config'
import { formatEstimatePct } from '@/features/after-hours/util/market/next-open-copy'
import { formatCountdown, formatExchangeTime } from '@/features/after-hours/util/phase/market-clock'
import { isCompact, visibleRows, widgetMarketLine } from '@/features/widget/util/widget-layout'
import { afterHoursRowsLabel } from '@/features/widget/util/after-hours-rows'
import type { AfterHoursRow } from '@/features/widget/util/after-hours-row'
import type { WidgetSnapshot } from '@/features/widget/util/widget-model'
import { formatPrice, UNPRICED } from '@/lib/format/format'

import { WidgetAttribution, WidgetIcon, WidgetLabel, WidgetQuoteRow, widgetFrame } from './widget-parts'
import { formatClock, formatRecorded } from './widget-time'
import type { WidgetPalette } from './widget-theme'

type AfterHoursWidgetProps = {
  /** The height the launcher gives the widget, in dp; 0 when it is not known. */
  heightDp: number
  nowMs: number
  palette: WidgetPalette
  snapshot: WidgetSnapshot | null
}

/** "open +1.8%": the estimate of the next open, while the exchange is closed and the backend has one. */
function nextOpenNote(row: AfterHoursRow): string | null {
  return row.nextOpenGapPct === null || row.market.isOpen ? null : `open ${formatEstimatePct(row.nextOpenGapPct)}`
}

/** A row opens its newest story, or the stock screen for a stock with no story. */
function rowUri(row: AfterHoursRow): string {
  return row.id === null
    ? `${links.appUrl}stock/${encodeURIComponent(row.ticker)}`
    : `${links.appUrl}after-hours/${encodeURIComponent(row.id)}`
}

/** The stocks the user follows or holds, filled up with the top movers: price and move since the close of the exchange. */
export function AfterHoursWidget({ heightDp, nowMs, palette, snapshot }: AfterHoursWidgetProps) {
  const compact = isCompact(heightDp)
  const rows = snapshot?.afterHours ?? []
  const [first] = rows
  // The state was computed when the data loaded. Recorded data stands at its recording, live data at this moment.
  const stateMs = snapshot?.demo === true && snapshot.asOf !== null ? Date.parse(snapshot.asOf) : nowMs

  if (snapshot === null || first === undefined) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={widgetFrame(palette, compact)}>
        <WidgetLabel palette={palette} text="After Hours" />
        <TextWidget
          style={{ color: palette.ink, fontSize: 15 }}
          text={
            snapshot === null ? 'Open Angler Pocket to set this up.' : 'No stock prices yet. Open the app to load them.'
          }
        />
        <WidgetAttribution palette={palette} />
      </FlexWidget>
    )
  }

  const stamp =
    snapshot.demo === true && snapshot.asOf !== null ? formatRecorded(snapshot.asOf) : formatClock(snapshot.savedAt)

  return (
    <FlexWidget clickAction="OPEN_APP" style={widgetFrame(palette, compact)}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: 6 }}>
        <WidgetIcon name={first.market.isOpen ? 'sun' : 'moon'} palette={palette} />
        <WidgetLabel
          palette={palette}
          text={widgetMarketLine(first.market, stateMs, formatExchangeTime, formatCountdown)}
        />
      </FlexWidget>
      <FlexWidget style={{ flex: 1, flexDirection: 'column', justifyContent: 'space-around', width: 'match_parent' }}>
        {rows.slice(0, visibleRows(heightDp, rows.length)).map((row) => (
          <WidgetQuoteRow
            key={row.ticker}
            label={row.ticker}
            note={nextOpenNote(row)}
            palette={palette}
            percent={row.market.isOpen && row.moveSessionPct !== null ? row.moveSessionPct : row.moveSinceLastClosePct}
            uri={rowUri(row)}
            value={row.priceUsd === null ? UNPRICED : formatPrice(row.priceUsd)}
          />
        ))}
      </FlexWidget>
      <WidgetAttribution note={`${afterHoursRowsLabel(rows)} · ${stamp}`} palette={palette} />
    </FlexWidget>
  )
}
