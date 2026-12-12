import { Pressable, View } from 'react-native'

import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import { formatLiquidity } from '@/features/after-hours/util/format-liquidity'
import { formatPrice } from '@/lib/format'

type AfterHoursUiCloseLineProps = {
  /** The token price on Solana at the last exchange close. */
  closePriceUsd: number
  /** The weekday of that close, for example "Fri". */
  closeWeekday: string
  liquidityUsd: number | null
  onInfo: () => void
}

/** The price at the close and the pool, in one line, with the way into the explanation. */
export function AfterHoursUiCloseLine({
  closePriceUsd,
  closeWeekday,
  liquidityUsd,
  onInfo,
}: AfterHoursUiCloseLineProps) {
  const pool = liquidityUsd === null || liquidityUsd === 0 ? null : `${formatLiquidity(liquidityUsd)} in the pool`
  return (
    <View className="flex-row items-center gap-1 px-1">
      <Text className="shrink text-label text-app-muted">
        {[`${formatPrice(closePriceUsd)} at the ${closeWeekday} close`, pool]
          .filter((part) => part !== null)
          .join(' · ')}
      </Text>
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
