import { View } from 'react-native'

import { Text } from '@/components/text'
import { formatUsd } from '@/lib/format'

/**
 * The reserve of the top pool of the token on Solana. A null or zero reserve is no pool: the backend sends null, and a
 * backend that is not updated yet still sends zero.
 */
export function AfterHoursUiLiquidity({ liquidityUsd }: { liquidityUsd: number | null }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-xs text-app-faint">Liquidity</Text>
      <Text className="text-xs text-app-muted" weight="medium">
        {liquidityUsd === null || liquidityUsd === 0 ? 'No pool' : formatUsd(liquidityUsd)}
      </Text>
    </View>
  )
}
