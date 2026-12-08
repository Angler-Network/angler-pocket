import { View } from 'react-native'

import { Text } from '@/components/text'
import { formatUsd } from '@/lib/format'

/** The reserve of the top pool of the token on Solana; none when the token has no priced pool. */
export function AfterHoursUiLiquidity({ liquidityUsd }: { liquidityUsd: number | null }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-xs text-app-faint">Liquidity</Text>
      <Text className="text-xs text-app-muted" weight="medium">
        {liquidityUsd === null ? 'No pool' : formatUsd(liquidityUsd)}
      </Text>
    </View>
  )
}
