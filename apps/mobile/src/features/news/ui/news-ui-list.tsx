import type { NewsItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/ui/card'
import { StateFrame } from '@/components/ui/state-frame'
import { NewsUiItem } from '@/features/news/ui/news-ui-item'

type NewsUiListProps = {
  items: readonly NewsItem[]
  now: number
  /** Symbols by mint, to name the token of each reaction. */
  symbols: ReadonlyMap<string, string>
  /** Symbol of the chosen filter, for the empty text. */
  filterSymbol: string | null
}

export function NewsUiList({ filterSymbol, items, now, symbols }: NewsUiListProps) {
  if (items.length === 0) {
    return (
      <Card>
        <StateFrame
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
        <NewsUiItem
          item={item}
          key={item.id}
          now={now}
          reactionSymbol={item.reaction ? symbols.get(item.reaction.mint) : undefined}
        />
      ))}
    </View>
  )
}
