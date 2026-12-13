import type { NewsItem } from '@angler-pocket/shared'
import { Chip } from 'heroui-native/chip'
import { View } from 'react-native'

import { Card } from '@/components/ui/card'
import { NewsReactionRow } from '@/components/news-reaction-row'

type NewsUiItemProps = {
  item: NewsItem
  /** The token the reaction is measured for. */
  reactionSymbol?: string
  /** Epoch ms; a prop so the item stays pure. */
  now: number
}

export function NewsUiItem({ item, now, reactionSymbol }: NewsUiItemProps) {
  return (
    <Card className="overflow-hidden">
      <NewsReactionRow item={item} now={now} reactionSymbol={reactionSymbol} />
      {item.coins.length > 0 ? (
        <View className="flex-row flex-wrap gap-2 px-4 pb-3">
          {item.coins.map((coin) => (
            <Chip className="rounded-md" color="default" key={coin} size="sm" variant="soft">
              {coin}
            </Chip>
          ))}
        </View>
      ) : null}
    </Card>
  )
}
