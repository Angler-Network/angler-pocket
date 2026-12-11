import { Pressable, View } from 'react-native'

import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import { TokenLogo } from '@/components/token-logo'

type MarketsUiMissingRowProps = {
  ticker: string
  onUnfollow: (ticker: string) => void
}

/** A followed stock the feed has no story and no price for this week: it stays on the list so it can be unfollowed. */
export function MarketsUiMissingRow({ onUnfollow, ticker }: MarketsUiMissingRowProps) {
  return (
    <View className="h-17 flex-row items-center gap-3 border-b border-app-hairline pl-4" testID="missing-row">
      <TokenLogo logoUrl={null} size="sm" symbol={ticker} />
      <View className="min-w-0 flex-1">
        <Text className="text-row" weight="semibold">
          {ticker}
        </Text>
        <Text className="text-label text-app-muted" weight="medium">
          No news this week
        </Text>
      </View>
      <Pressable
        accessibilityLabel={`Unfollow ${ticker}`}
        accessibilityRole="button"
        className="size-12 items-center justify-center"
        onPress={() => onUnfollow(ticker)}
        testID={`follow-${ticker}`}
      >
        <Icon colorClassName="accent-app-brand" name="star" size={22} />
      </Pressable>
    </View>
  )
}
