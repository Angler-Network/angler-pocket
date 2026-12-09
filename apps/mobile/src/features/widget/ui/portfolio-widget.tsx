// The widget library calls these components as plain functions, outside a render: the React Compiler's memo cache would throw there and leave the widget blank.
'use no memo'

import { FlexWidget, TextWidget } from 'react-native-android-widget'

import type { WidgetSnapshot } from '@/features/widget/util/widget-model'
import { formatUsd, formatUsdChange, UNPRICED } from '@/lib/format'

import { WidgetAttribution, WidgetChange, WidgetHeader, WidgetLabel, widgetFrame } from './widget-parts'
import { widgetTheme } from './widget-theme'

const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

/** The portfolio total, its 24 h change and the top mover, from the last snapshot of the app. */
export function PortfolioWidget({ snapshot }: { snapshot: WidgetSnapshot | null }) {
  const portfolio = snapshot?.portfolio ?? null

  if (snapshot === null || snapshot.wallet === null || portfolio === null) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={widgetFrame}>
        <WidgetLabel text="Portfolio" />
        <TextWidget
          style={{ color: widgetTheme.ink, fontSize: 14 }}
          text="Open Angler Pocket and connect a wallet to see your portfolio here."
        />
        <WidgetAttribution />
      </FlexWidget>
    )
  }

  return (
    <FlexWidget clickAction="OPEN_APP" style={widgetFrame}>
      <WidgetHeader demo={snapshot.demo === true}>
        <WidgetLabel text={snapshot.sample ? 'Sample wallet' : 'Portfolio'} />
      </WidgetHeader>
      <TextWidget
        style={{ color: widgetTheme.ink, fontSize: 26, fontWeight: '700' }}
        text={portfolio.priced ? formatUsd(portfolio.totalValueUsd) : UNPRICED}
      />
      <FlexWidget
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: 'match_parent' }}
      >
        {portfolio.priced && portfolio.change24hPct !== null ? (
          <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: 6 }}>
            <WidgetChange percent={portfolio.change24hPct} size={13} />
            <WidgetLabel size={11} text={`${formatUsdChange(portfolio.change24hUsd)} in 24 h`} />
          </FlexWidget>
        ) : (
          <WidgetLabel size={11} text="No 24 h change yet" />
        )}
        {portfolio.topMover === null ? null : (
          <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: 4 }}>
            <WidgetLabel size={11} text={`Top ${portfolio.topMover.symbol}`} />
            <WidgetChange percent={portfolio.topMover.change24hPct} size={11} />
          </FlexWidget>
        )}
      </FlexWidget>
      <WidgetAttribution note={`Updated ${time.format(new Date(portfolio.updatedAt))}`} />
    </FlexWidget>
  )
}
