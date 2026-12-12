import type { NewsItem } from '@angler-pocket/shared'
import { openBrowserAsync } from 'expo-web-browser'
import { Pressable, View } from 'react-native'

import { ChangeText } from '@/components/change-text'
import { Text } from '@/components/text'
import { formatReactionDetail } from '@/lib/reaction'
import { formatSourceAge } from '@/lib/time-ago'

type NewsReactionRowProps = {
  item: NewsItem
  /** The token the reaction is measured for, when the caller knows it. */
  reactionSymbol?: string
  /** Epoch ms; a prop so the row stays pure. */
  now: number
}

export function NewsReactionRow({ item, now, reactionSymbol }: NewsReactionRowProps) {
  const { url } = item
  const meta = formatSourceAge(item.source, item.publishedAt, now)

  return (
    <Pressable
      accessibilityRole={url === null ? undefined : 'link'}
      className="gap-2 px-4 py-3 active:bg-app-chip"
      disabled={url === null}
      onPress={url === null ? undefined : () => void openBrowserAsync(url)}
    >
      <Text numberOfLines={3} weight="medium">
        {item.title}
      </Text>
      <Text className="text-caption text-app-faint">{meta}</Text>
      {item.reaction === null ? null : (
        <View className="flex-row items-center gap-2">
          <ChangeText className="text-label" percent={item.reaction.changePct} />
          <Text className="flex-1 text-caption text-app-muted">
            {formatReactionDetail(item.reaction, reactionSymbol)}
          </Text>
        </View>
      )}
    </Pressable>
  )
}
