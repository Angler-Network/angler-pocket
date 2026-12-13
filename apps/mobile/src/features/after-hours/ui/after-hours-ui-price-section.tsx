import { useState } from 'react'
import { View } from 'react-native'

import { Text } from '@/components/text'
import { marketClock } from '@/config'
import { AfterHoursUiChart } from '@/features/after-hours/ui/after-hours-ui-chart'
import { AfterHoursUiCloseLine } from '@/features/after-hours/ui/after-hours-ui-close-line'
import { AfterHoursUiQuote } from '@/features/after-hours/ui/after-hours-ui-quote'
import { formatChartTime } from '@/features/after-hours/util/chart-time'
import { weekdayOf } from '@/features/after-hours/util/market-label'
import { rangeCaption } from '@/features/after-hours/util/stock-range'
import type { useStockChart } from '@/features/after-hours/data-access/use-stock-chart'
import type { StockSubject } from '@/features/after-hours/util/stock-subject'

type AfterHoursUiPriceSectionProps = {
  chart: ReturnType<typeof useStockChart>
  item: StockSubject
  /** Names the time of the recording, for recorded data; null for live data. */
  asOfLabel: string | null
  onInfo: () => void
}

/** The price, its move, the close and the chart. It owns the time under the finger, so a drag redraws the price and nothing above. */
export function AfterHoursUiPriceSection({ asOfLabel, chart, item, onInfo }: AfterHoursUiPriceSectionProps) {
  const [activeTime, setActiveTime] = useState<number | null>(null)
  const touched = activeTime === null ? undefined : chart.points.find((point) => point.time === activeTime)
  const closeWeekday = weekdayOf(item.market.lastCloseAt, marketClock.timeZone)

  return (
    <View className="gap-3">
      <AfterHoursUiQuote
        caption={
          touched === undefined
            ? rangeCaption(chart.range, item.market.lastCloseAt, marketClock.timeZone)
            : formatChartTime(touched.time, chart.range, marketClock)
        }
        movePct={chart.movePct}
        priceUsd={touched?.close ?? chart.restingPrice.priceUsd}
      />
      <AfterHoursUiCloseLine
        closePriceUsd={item.priceAtLastCloseUsd}
        closeWeekday={closeWeekday}
        liquidityUsd={item.token.liquidityUsd}
        onInfo={onInfo}
      />
      {asOfLabel === null ? null : (
        <Text className="px-1 text-caption text-app-faint">Recorded data, as of {asOfLabel}</Text>
      )}
      <AfterHoursUiChart
        closePriceUsd={item.priceAtLastCloseUsd}
        closeWeekday={closeWeekday}
        onActiveTimeChange={setActiveTime}
        onRangeChange={chart.select}
        onRetry={chart.refetch}
        options={chart.options}
        points={chart.points}
        problem={chart.problem}
        range={chart.range}
        switching={chart.isSwitching}
        theme={chart.theme}
      />
    </View>
  )
}
