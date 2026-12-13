import type { NewsItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/ui/card'
import { NewsReactionRow } from '@/components/news-reaction-row'
import { SectionHeader } from '@/components/section-header'
import { SkeletonBlock, SkeletonPulse } from '@/components/skeleton'
import { Text } from '@/components/text'
import { skeleton } from '@/config'
import { cn } from '@/lib/cn'

type TokenUiNewsProps = {
  items: readonly NewsItem[]
  now: number
  status: 'loading' | 'unavailable' | 'ready'
}

export function TokenUiNews({ items, now, status }: TokenUiNewsProps) {
  return (
    <View className="gap-2">
      <SectionHeader title="News" />
      <Card className="overflow-hidden">
        {status === 'loading' ? <NewsSkeleton /> : null}
        {status === 'unavailable' ? (
          <Text className="px-4 py-6 text-center text-label text-app-muted">News is unavailable right now.</Text>
        ) : null}
        {status === 'ready' && items.length === 0 ? (
          <Text className="px-4 py-6 text-center text-label text-app-muted">No recent news</Text>
        ) : null}
        {status === 'ready'
          ? items.map((item, index) => (
              <View className={index > 0 ? 'border-t border-app-hairline' : undefined} key={item.id}>
                <NewsReactionRow item={item} now={now} />
              </View>
            ))
          : null}
      </Card>
    </View>
  )
}

/** The rows of the news while they load: a headline of two lines, then the source and age. */
function NewsSkeleton() {
  return (
    <SkeletonPulse label="Loading news">
      {Array.from({ length: skeleton.newsRows }, (_, index) => (
        <View className={cn('gap-2 px-4 py-3', index > 0 && 'border-t border-app-hairline')} key={index}>
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-2/3" />
          <SkeletonBlock className="h-3 w-28" />
        </View>
      ))}
    </SkeletonPulse>
  )
}
