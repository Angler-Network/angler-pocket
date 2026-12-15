import type { ReactNode } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'

import { PRICE_CHART_HEIGHT } from '@/components/chart/price-chart'
import { skeleton } from '@/config'
import { cn } from '@/lib/cn'

const pulse = { from: { opacity: 1 }, to: { opacity: skeleton.pulseOpacity } }

type SkeletonPulseProps = {
  children: ReactNode
  /** What is loading, for a screen reader: "Loading news". */
  label: string
  testID?: string
}

/** One slow pulse over a whole loading shape, so its blocks fade together and not each on its own clock. */
export function SkeletonPulse({ children, label, testID }: SkeletonPulseProps) {
  return (
    <Animated.View
      accessibilityLabel={label}
      accessibilityRole="progressbar"
      style={{
        animationName: pulse,
        animationDuration: skeleton.pulseDuration,
        animationIterationCount: 'infinite',
        animationDirection: 'alternate',
        animationTimingFunction: 'ease-in-out',
      }}
      testID={testID}
    >
      {children}
    </Animated.View>
  )
}

/** A block in the chip colour that stands in for a line of text, a figure or a picture; size it with `className`. */
export function SkeletonBlock({ className }: { className: string }) {
  return <View className={cn('rounded-control bg-app-chip', className)} />
}

/** The area of a price chart while its candles load: one block of the chart's height, so the card does not jump. */
export function ChartAreaSkeleton() {
  return <View className="rounded-control bg-app-chip" style={{ height: PRICE_CHART_HEIGHT }} />
}
