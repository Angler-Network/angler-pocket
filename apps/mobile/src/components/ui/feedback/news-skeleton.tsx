import { View } from 'react-native'

import { SkeletonBlock, SkeletonPulse } from '@/components/ui/feedback/skeleton'
import { skeleton } from '@/config'
import { cn } from '@/lib/cn'

/** The rows of a news card while they load, in the shape of a feed row: the source line, a headline of two lines. */
export function NewsSkeleton() {
  return (
    <SkeletonPulse label="Loading news">
      {Array.from({ length: skeleton.newsRows }, (_, index) => (
        <View className={cn('gap-2 px-4 py-4', index > 0 && 'border-t border-app-hairline')} key={index}>
          <SkeletonBlock className="h-3 w-28" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-2/3" />
        </View>
      ))}
    </SkeletonPulse>
  )
}
