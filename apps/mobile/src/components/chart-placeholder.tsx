import { View } from 'react-native'

import { PRICE_CHART_HEIGHT } from '@/components/price-chart'
import { ChartAreaSkeleton, SkeletonPulse } from '@/components/skeleton'
import { Text } from '@/components/text'

type ChartProblemKind = 'loading' | 'no_market' | 'unavailable'

const problemText: Record<Exclude<ChartProblemKind, 'loading'>, string> = {
  no_market: 'No market data for this token yet.',
  unavailable: 'The chart is unavailable. Pull down to try again.',
}

/** What takes the place of a price chart that cannot draw: its outline while the candles load, else why it is missing. */
export function ChartPlaceholder({ problem }: { problem: ChartProblemKind }) {
  if (problem === 'loading') {
    return (
      <SkeletonPulse label="Loading chart">
        <View className="px-4">
          <ChartAreaSkeleton />
        </View>
      </SkeletonPulse>
    )
  }
  return (
    <View className="items-center justify-center" style={{ height: PRICE_CHART_HEIGHT }}>
      <Text className="px-6 text-center text-label text-app-muted">{problemText[problem]}</Text>
    </View>
  )
}
