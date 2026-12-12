import { View } from 'react-native'

import { Text } from '@/components/text'
import { formatLiquidity } from '@/features/after-hours/util/format-liquidity'

/** The reserve of the top pool of the token on Solana. */
export function AfterHoursUiLiquidity({ liquidityUsd }: { liquidityUsd: number | null }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-caption text-app-faint">Liquidity</Text>
      <Text className="text-caption text-app-muted" weight="medium">
        {formatLiquidity(liquidityUsd)}
      </Text>
    </View>
  )
}
