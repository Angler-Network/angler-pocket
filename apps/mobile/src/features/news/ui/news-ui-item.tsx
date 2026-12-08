import type { NewsItem } from '@angler-pocket/shared'
import { Chip } from 'heroui-native/chip'
import { Pressable, View } from 'react-native'

import { Card } from '@/components/card'
import { ChangeBadge } from '@/components/change-badge'
import { Text } from '@/components/text'
import { formatAge } from '@/lib/format-age'

type NewsUiItemProps = {
  item: NewsItem
  now: Date
  /** Called with the article link; an item without a link is not pressable. */
  onOpen: (url: string) => void
}

export function NewsUiItem({ item, now, onOpen }: NewsUiItemProps) {
  const { url } = item
  const meta = [item.source, formatAge(item.publishedAt, now)].filter(Boolean).join(' · ')

  return (
    <Card>
      <Pressable
        accessibilityRole={url ? 'link' : undefined}
        className="gap-2 p-4 active:bg-app-chip"
        disabled={url === null}
        onPress={url ? () => onOpen(url) : undefined}
      >
        <Text className="text-sm text-app-muted">{meta}</Text>
        <Text weight="semibold">{item.title}</Text>
        {item.summary ? (
          <Text className="text-sm leading-5 text-app-muted" numberOfLines={3}>
            {item.summary}
          </Text>
        ) : null}
        <View className="flex-row flex-wrap items-center gap-2 pt-1">
          {item.coins.map((coin) => (
            <Chip color="default" key={coin} size="sm" variant="soft">
              {coin}
            </Chip>
          ))}
          {item.reaction ? (
            <>
              <ChangeBadge percent={item.reaction.changePct} />
              <Text className="text-xs text-app-muted">since published</Text>
            </>
          ) : null}
        </View>
      </Pressable>
    </Card>
  )
}
