import type { AfterHoursItem } from '@angler-pocket/shared'
import { Pressable, View } from 'react-native'

import { Card } from '@/components/ui/card'
import { SectionHeader } from '@/components/section-header'
import { Text } from '@/components/text'
import { formatTimeAgo } from '@/lib/time-ago'

type AfterHoursUiRelatedProps = {
  ticker: string
  /** The other stories about the same stock. */
  items: readonly AfterHoursItem[]
  now: number
  onSelect: (id: string) => void
}

export function AfterHoursUiRelated({ items, now, onSelect, ticker }: AfterHoursUiRelatedProps) {
  if (items.length === 0) return null

  return (
    <View className="gap-2">
      <SectionHeader title={`More about ${ticker}`} />
      <Card className="overflow-hidden">
        {items.map((item, index) => (
          <Pressable
            accessibilityRole="button"
            className={`gap-1 px-4 py-3 active:bg-app-chip ${index > 0 ? 'border-t border-app-hairline' : ''}`}
            key={item.id}
            onPress={() => onSelect(item.id)}
          >
            <Text numberOfLines={2} weight="medium">
              {item.title}
            </Text>
            <Text className="text-caption text-app-faint">{formatTimeAgo(item.publishedAt, now)}</Text>
          </Pressable>
        ))}
      </Card>
    </View>
  )
}
