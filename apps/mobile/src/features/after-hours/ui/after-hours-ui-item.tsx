import type { AfterHoursItem } from '@angler-pocket/shared'
import { Chip } from 'heroui-native/chip'
import { Pressable, View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import { TokenLogo } from '@/components/token-logo'
import { AfterHoursUiLiquidity } from '@/features/after-hours/ui/after-hours-ui-liquidity'
import { AfterHoursUiMarketStatus } from '@/features/after-hours/ui/after-hours-ui-market-status'
import { AfterHoursUiMoves } from '@/features/after-hours/ui/after-hours-ui-moves'
import { AfterHoursUiThinChip } from '@/features/after-hours/ui/after-hours-ui-thin-chip'
import { formatMoreStories } from '@/features/after-hours/util/group-stories'
import { formatCameOutAfterClose, formatSinceClose } from '@/features/after-hours/util/market-label'
import { formatTimeAgo } from '@/lib/time-ago'

// Android measures a headline that fills the card to the pixel as two lines and draws it on one, which leaves a blank
// line under it. One dp of room in the measure pass settles it; the card padding hides the overhang.
const TITLE_MEASURE_SLACK = { marginRight: -1 } as const

type AfterHoursUiItemProps = {
  asOfLabel: string | null
  item: AfterHoursItem
  isFollowed: boolean
  /** How many other stories about the same stock the feed holds. */
  moreStories: number
  /** Epoch ms; a prop so the item stays pure. */
  now: number
  onPress: (id: string) => void
}

export function AfterHoursUiItem({ asOfLabel, isFollowed, item, moreStories, now, onPress }: AfterHoursUiItemProps) {
  const meta = [item.source, formatTimeAgo(item.publishedAt, now)].filter((part) => part !== null).join(' · ')

  return (
    <Card className="overflow-hidden">
      <Pressable
        accessibilityRole="button"
        className="gap-3 px-4 py-3 active:bg-app-chip"
        testID="story-row"
        onPress={() => onPress(item.id)}
      >
        <View className="flex-row items-center gap-3">
          <TokenLogo logoUrl={item.token.logoUrl} symbol={item.ticker} />
          <View className="flex-1 gap-0.5">
            <Text weight="semibold">
              {item.ticker} · {item.company}
            </Text>
            <AfterHoursUiMarketStatus asOfLabel={asOfLabel} market={item.market} />
          </View>
        </View>
        {isFollowed || item.closedAtPublish || item.thinLiquidity ? (
          <View className="flex-row flex-wrap gap-2">
            {isFollowed ? (
              <Chip color="accent" size="sm" variant="soft">
                Following
              </Chip>
            ) : null}
            {item.closedAtPublish ? (
              <Chip color="default" size="sm" variant="soft">
                {formatCameOutAfterClose(item.closeBeforePublishAt)}
              </Chip>
            ) : null}
            {item.thinLiquidity ? <AfterHoursUiThinChip /> : null}
          </View>
        ) : null}
        <View className="gap-1">
          <Text numberOfLines={3} style={TITLE_MEASURE_SLACK} weight="medium">
            {item.title}
          </Text>
          <Text className="text-xs text-app-faint">{meta}</Text>
        </View>
        <AfterHoursUiMoves
          sinceCloseLabel={formatSinceClose(item.market.lastCloseAt)}
          sinceClosePct={item.moveSinceLastClosePct}
          sincePublishPct={item.moveSincePublishPct}
        />
        <AfterHoursUiLiquidity liquidityUsd={item.token.liquidityUsd} />
        {moreStories > 0 ? (
          <Text className="text-xs text-app-muted" weight="medium">
            {formatMoreStories(moreStories, item.ticker)}
          </Text>
        ) : null}
      </Pressable>
    </Card>
  )
}
