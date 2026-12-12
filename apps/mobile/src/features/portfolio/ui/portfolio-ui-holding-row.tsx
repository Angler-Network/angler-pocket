import type { Holding } from '@angler-pocket/shared'
import { useRouter } from 'expo-router'
import { View } from 'react-native'

import { ChangeText } from '@/components/change-text'
import { ListRow } from '@/components/list-row'
import { Text } from '@/components/text'
import { TokenLogo } from '@/components/token-logo'
import { formatAmount, formatUsd, UNPRICED } from '@/lib/format'

export function PortfolioUiHoldingRow({ holding }: { holding: Holding }) {
  const router = useRouter()

  return (
    <ListRow
      onPress={() =>
        router.push({
          pathname: '/token/[mint]',
          params: { mint: holding.mint },
        })
      }
      leading={<TokenLogo logoUrl={holding.logoUrl} symbol={holding.symbol} />}
      subtitle={`${formatAmount(holding.amount)} ${holding.symbol}`}
      title={holding.symbol}
      trailing={
        <View className="items-end gap-1">
          <Text weight="medium">{holding.valueUsd === null ? UNPRICED : formatUsd(holding.valueUsd)}</Text>
          {holding.change24hPct === null ? null : <ChangeText className="text-label" percent={holding.change24hPct} />}
        </View>
      }
    />
  )
}
