// The widget library calls these components as plain functions, outside a render: the React Compiler's memo cache would throw there and leave the widget blank.
'use no memo'

import { FlexWidget, TextWidget } from 'react-native-android-widget'

import { links } from '@/config'
import { formatAsOf, formatMarketStateAt, formatSinceClose } from '@/features/after-hours/util/market-label'
import type { AfterHoursRow, WidgetSnapshot } from '@/features/widget/util/widget-model'
import { UNPRICED } from '@/lib/format'
import { formatScalingCompact } from '@/lib/multiplier-label'

import { WidgetAttribution, WidgetChange, WidgetHeader, WidgetLabel, widgetFrame } from './widget-parts'
import { widgetTheme } from './widget-theme'

function Row({ row }: { row: AfterHoursRow }) {
  const scaling = formatScalingCompact(row.multiplier)
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: `${links.appUrl}after-hours/${encodeURIComponent(row.id)}` }}
      style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: 'match_parent' }}
    >
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: 6 }}>
        <TextWidget style={{ color: widgetTheme.ink, fontSize: 14, fontWeight: '600' }} text={row.ticker} />
        {scaling === null ? null : <WidgetLabel size={11} text={scaling} />}
      </FlexWidget>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: 6 }}>
        <WidgetLabel size={11} text={formatSinceClose(row.closeAt).replace('On Solana ', '')} />
        {row.moveSinceLastClosePct === null ? (
          <WidgetLabel text={UNPRICED} />
        ) : (
          <WidgetChange percent={row.moveSinceLastClosePct} size={13} />
        )}
      </FlexWidget>
    </FlexWidget>
  )
}

/** "Market closed: what the chain says" for the stocks the user follows or holds, from the last snapshot of the app. */
export function AfterHoursWidget({ nowMs, snapshot }: { nowMs: number; snapshot: WidgetSnapshot | null }) {
  const [first] = snapshot?.afterHours ?? []
  // The state was computed when the data loaded. Recorded data stands at its recording, live data at this moment.
  const stateMs = snapshot?.demo === true && snapshot.asOf !== null ? Date.parse(snapshot.asOf) : nowMs

  return (
    <FlexWidget clickAction="OPEN_APP" style={widgetFrame}>
      <WidgetHeader demo={snapshot?.demo === true}>
        <TextWidget style={{ color: widgetTheme.brand, fontSize: 12, fontWeight: '600' }} text="After Hours" />
      </WidgetHeader>
      {first === undefined ? (
        <TextWidget
          style={{ color: widgetTheme.ink, fontSize: 14 }}
          text={
            snapshot === null
              ? 'Open Angler Pocket to set this up.'
              : 'Follow a stock in the app to see what the chain says while its market is closed.'
          }
        />
      ) : (
        <FlexWidget style={{ flexDirection: 'column', flexGap: 6, width: 'match_parent' }}>
          <WidgetLabel size={11} text={`${formatMarketStateAt(first.market, stateMs)} · what the chain says`} />
          {snapshot?.afterHours.map((row) => (
            <Row key={row.id} row={row} />
          ))}
        </FlexWidget>
      )}
      <WidgetAttribution
        note={
          snapshot?.demo === true && snapshot.asOf !== null ? `Recorded, as of ${formatAsOf(snapshot.asOf)}` : undefined
        }
      />
    </FlexWidget>
  )
}
