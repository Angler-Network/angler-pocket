import type { AfterHoursItem } from '@angler-pocket/shared'
import { Chip } from 'heroui-native/chip'
import { Pressable, View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import { TokenLogo } from '@/components/token-logo'
import { AfterHoursUiLiquidity } from '@/features/after-hours/ui/after-hours-ui-liquidity'
import { AfterHoursUiMarketStatus } from '@/features/after-hours/ui/after-hours-ui-market-status'
import { AfterHoursUiMoves } from '@/features/after-hours/ui/after-hours-ui-moves'
import { formatTimeAgo } from '@/lib/time-ago'

type AfterHoursUiItemProps = {
  item: AfterHoursItem
  isFollowed: boolean
  /** Epoch ms; a prop so the item stays pure. */
  now: number
  onPress: (id: string) => void
}

export function AfterHoursUiItem({ isFollowed, item, now, onPress }: AfterHoursUiItemProps) {
  const meta = [item.source, formatTimeAgo(item.publishedAt, now)].filter((part) => part !== null).join(' · ')

  return (
    <Card className="overflow-hidden">
      <Pressable
        accessibilityRole="button"
        className="gap-3 px-4 py-3 active:bg-app-chip"
        onPress={() => onPress(item.id)}
      >
        <View className="flex-row items-center gap-3">
          <TokenLogo logoUrl={item.token.logoUrl} symbol={item.ticker} />
          <View className="flex-1 gap-0.5">
            <Text numberOfLines={1} weight="semibold">
              {item.ticker} · {item.company}
            </Text>
            <AfterHoursUiMarketStatus market={item.market} />
          </View>
          {isFollowed ? (
            <Chip color="accent" size="sm" variant="soft">
              Following
            </Chip>
          ) : null}
        </View>
        <View className="gap-1">
          <Text numberOfLines={3} weight="medium">
            {item.title}
          </Text>
          <Text className="text-xs text-app-faint">{meta}</Text>
        </View>
        <AfterHoursUiMoves sinceClosePct={item.moveSinceClosePct} sincePublishPct={item.moveSincePublishPct} />
        <AfterHoursUiLiquidity liquidityUsd={item.token.liquidityUsd} />
      </Pressable>
    </Card>
  )
}
