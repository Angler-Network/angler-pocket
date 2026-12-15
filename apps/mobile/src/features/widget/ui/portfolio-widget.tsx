// The widget library calls these components as plain functions, outside a render: the React Compiler's memo cache would throw there and leave the widget blank.
'use no memo'

import { FlexWidget, TextWidget } from 'react-native-android-widget'

import { isCompact, visibleRows } from '@/features/widget/util/widget-layout'
import type { WidgetSnapshot } from '@/features/widget/util/widget-model'
import { formatUsd, formatUsdChange, UNPRICED } from '@/lib/format/format'

import { WidgetAttribution, WidgetChange, WidgetLabel, WidgetQuoteRow, widgetFrame } from './widget-parts'
import { formatClock, formatRecorded } from './widget-time'
import type { WidgetPalette } from './widget-theme'

type PortfolioWidgetProps = {
  /** The height the launcher gives the widget, in dp; 0 when it is not known. */
  heightDp: number
  palette: WidgetPalette
  snapshot: WidgetSnapshot | null
}

/** The portfolio total, its 24 h change and the largest holdings, from the last snapshot of the app. */
export function PortfolioWidget({ heightDp, palette, snapshot }: PortfolioWidgetProps) {
  const compact = isCompact(heightDp)
  const portfolio = snapshot?.portfolio ?? null

  if (snapshot === null || snapshot.wallet === null || portfolio === null) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={widgetFrame(palette, compact)}>
        <WidgetLabel palette={palette} text="Portfolio" />
        <TextWidget
          style={{ color: palette.ink, fontSize: 18, fontWeight: '600' }}
          text="Connect a wallet or follow a stock"
        />
        <WidgetAttribution palette={palette} />
      </FlexWidget>
    )
  }

  const note =
    snapshot.demo === true ? formatRecorded(portfolio.updatedAt) : `Updated ${formatClock(portfolio.updatedAt)}`
  const holdings = portfolio.holdings.slice(0, visibleRows(heightDp, portfolio.holdings.length))

  return (
    <FlexWidget clickAction="OPEN_APP" style={widgetFrame(palette, compact)}>
      <WidgetLabel palette={palette} text={snapshot.sample ? 'Sample wallet' : 'Portfolio'} />
      <FlexWidget style={{ flexDirection: 'column', flexGap: 2, width: 'match_parent' }}>
        <TextWidget
          style={{ color: palette.ink, fontSize: 24, fontWeight: '600' }}
          text={portfolio.priced ? formatUsd(portfolio.totalValueUsd) : UNPRICED}
        />
        {portfolio.priced && portfolio.change24hPct !== null ? (
          <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', flexGap: 6 }}>
            <WidgetChange palette={palette} percent={portfolio.change24hPct} size={13} />
            <WidgetLabel palette={palette} text={`${formatUsdChange(portfolio.change24hUsd)} in 24h`} />
          </FlexWidget>
        ) : (
          <WidgetLabel
            palette={palette}
            text={
              portfolio.holdings.length === 0
                ? 'This wallet is empty. Follow a stock to see it here.'
                : 'No 24h change yet'
            }
          />
        )}
      </FlexWidget>
      <FlexWidget style={{ flex: 1, flexDirection: 'column', justifyContent: 'space-around', width: 'match_parent' }}>
        {holdings.map((holding) => (
          <WidgetQuoteRow
            key={holding.symbol}
            label={holding.symbol}
            palette={palette}
            percent={holding.change24hPct}
            value={formatUsd(holding.valueUsd)}
          />
        ))}
      </FlexWidget>
      <WidgetAttribution note={note} palette={palette} />
    </FlexWidget>
  )
}
