import type { NewsItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { NewsUiItem } from '@/features/news/ui/news-ui-item'

type NewsUiListProps = {
  items: readonly NewsItem[]
  now: Date
  onOpen: (url: string) => void
  /** Symbol of the chosen filter, for the empty text. */
  filterSymbol: string | null
}

export function NewsUiList({ filterSymbol, items, now, onOpen }: NewsUiListProps) {
  if (items.length === 0) {
    return (
      <Card>
        <EmptyState
          description={filterSymbol ? `No recent news about ${filterSymbol}.` : 'No recent news about your tokens.'}
          icon="newspaper-outline"
          title="No news"
        />
      </Card>
    )
  }

  return (
    <View className="gap-3">
      {items.map((item) => (
        <NewsUiItem item={item} key={item.id} now={now} onOpen={onOpen} />
      ))}
    </View>
  )
}
