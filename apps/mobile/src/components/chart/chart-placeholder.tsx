import { View } from 'react-native'

import { Button } from '@/components/ui/button'
import { PRICE_CHART_HEIGHT } from '@/components/chart/price-chart'
import { ChartAreaSkeleton, SkeletonPulse } from '@/components/ui/feedback/skeleton'
import { Text } from '@/components/ui/text'

type ChartProblemKind = 'loading' | 'no_market' | 'unavailable'

const problemText: Record<Exclude<ChartProblemKind, 'loading'>, string> = {
  no_market: 'No market data for this token yet.',
  unavailable: 'The chart did not load.',
}

type ChartPlaceholderProps = {
  problem: ChartProblemKind
  /** Asks for the candles again; offered when they failed to load. */
  onRetry: () => void
}

/** What takes the place of a price chart that cannot draw: its outline while the candles load, else why it is missing. */
export function ChartPlaceholder({ onRetry, problem }: ChartPlaceholderProps) {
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
    <View className="items-center justify-center gap-3" style={{ height: PRICE_CHART_HEIGHT }}>
      <Text className="px-6 text-center text-label text-app-muted">{problemText[problem]}</Text>
      {problem === 'unavailable' ? (
        <Button onPress={onRetry} size="sm" variant="outline">
          Try again
        </Button>
      ) : null}
    </View>
  )
}
