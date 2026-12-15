import { View } from 'react-native'

import { Card } from '@/components/ui/data/card'
import { ChartAreaSkeleton, SkeletonBlock, SkeletonPulse } from '@/components/ui/feedback/skeleton'
import { skeleton } from '@/config'
import { cn } from '@/lib/cn'

type LoadingStateProps = {
  /** What is loading, for a screen reader: "Loading news". */
  label: string
  /** The shape of the screen that is coming: a list of rows, or a price with its chart and a card under it. */
  layout?: 'rows' | 'chart'
}

/** The shape of a screen before its data arrives, in chip-coloured blocks: the layout does not jump when it loads. */
export function LoadingState({ label, layout = 'rows' }: LoadingStateProps) {
  return (
    <SkeletonPulse label={label} testID="loading-skeleton">
      {layout === 'rows' ? <RowsShape /> : <ChartShape />}
    </SkeletonPulse>
  )
}

function RowsShape() {
  return (
    <Card className="overflow-hidden">
      {Array.from({ length: skeleton.listRows }, (_, index) => (
        <View
          className={cn('flex-row items-center gap-3 p-4', index > 0 && 'border-t border-app-hairline')}
          key={index}
        >
          <SkeletonBlock className="size-9 rounded-full" />
          <View className="flex-1 gap-2">
            <SkeletonBlock className="h-4 w-20" />
            <SkeletonBlock className="h-3 w-36" />
          </View>
          <SkeletonBlock className="h-4 w-16" />
        </View>
      ))}
    </Card>
  )
}

function ChartShape() {
  return (
    <View className="gap-4">
      <View className="gap-2 px-1">
        <SkeletonBlock className="h-4 w-24" />
        <SkeletonBlock className="h-10 w-44" />
        <SkeletonBlock className="h-3 w-32" />
      </View>
      <Card className="px-4 py-3">
        <ChartAreaSkeleton />
      </Card>
      <Card className="gap-2 p-4">
        <SkeletonBlock className="h-4 w-3/4" />
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-3 w-1/2" />
      </Card>
    </View>
  )
}
