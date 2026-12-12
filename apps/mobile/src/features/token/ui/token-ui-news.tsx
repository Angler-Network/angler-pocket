import type { NewsItem } from '@angler-pocket/shared'
import { ActivityIndicator, View } from 'react-native'

import { Card } from '@/components/card'
import { NewsReactionRow } from '@/components/news-reaction-row'
import { SectionHeader } from '@/components/section-header'
import { Text } from '@/components/text'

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
        {status === 'loading' ? (
          <View className="items-center py-8">
            <ActivityIndicator />
          </View>
        ) : null}
        {status === 'unavailable' ? (
          <Text className="px-4 py-6 text-center text-label text-app-muted">News is unavailable right now.</Text>
        ) : null}
        {status === 'ready' && items.length === 0 ? (
          <Text className="px-4 py-6 text-center text-label text-app-muted">No news about this token yet.</Text>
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
