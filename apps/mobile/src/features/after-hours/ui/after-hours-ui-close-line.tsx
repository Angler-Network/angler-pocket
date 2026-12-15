import { Pressable, View } from 'react-native'

import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { formatLiquidity } from '@/features/after-hours/util/format-liquidity'
import { formatPrice } from '@/lib/format/format'

type AfterHoursUiCloseLineProps = {
  /** The token price on Solana at the last exchange close. */
  closePriceUsd: number
  /** The weekday of that close, for example "Fri". */
  closeWeekday: string
  liquidityUsd: number | null
  onInfo: () => void
}

/**
 * The token price on Solana at the close, the pool under it, and the way into the explanation. Two lines, so neither is cut
 * or wraps on a narrow phone.
 */
export function AfterHoursUiCloseLine({
  closePriceUsd,
  closeWeekday,
  liquidityUsd,
  onInfo,
}: AfterHoursUiCloseLineProps) {
  const pool = liquidityUsd === null || liquidityUsd === 0 ? null : `${formatLiquidity(liquidityUsd)} in the pool`
  return (
    <View className="flex-row items-center gap-1 px-1">
      <View className="min-w-0 shrink">
        <Text className="text-label text-app-muted" numberOfLines={2}>
          {`${formatPrice(closePriceUsd)} · Solana pool price at the ${closeWeekday} market close`}
        </Text>
        {pool === null ? null : (
          <Text className="text-label text-app-muted" numberOfLines={1}>
            {pool}
          </Text>
        )}
      </View>
      <Pressable
        accessibilityLabel="How this price is made"
        accessibilityRole="button"
        className="size-12 items-center justify-center"
        hitSlop={4}
        onPress={onInfo}
        testID="price-info-button"
      >
        <Icon colorClassName="accent-app-muted" name="information-circle-outline" size={20} />
      </Pressable>
    </View>
  )
}
