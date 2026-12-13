import type { Holding } from '@angler-pocket/shared'
import { useRouter } from 'expo-router'
import { View } from 'react-native'

import { ChangeText } from '@/components/change-text'
import { ListRow } from '@/components/list-row'
import { Text } from '@/components/text'
import { TokenLogo } from '@/components/token-logo'
import { formatAmountWithSymbol } from '@/lib/amount-text'
import { formatUsd, UNPRICED } from '@/lib/format'

type PortfolioUiHoldingRowProps = {
  holding: Holding
  /** For a tokenized stock: its move since the last close and what that close is called, "Since Fri close". */
  sinceClose?: { movePct: number | null; label: string }
}

export function PortfolioUiHoldingRow({ holding, sinceClose }: PortfolioUiHoldingRowProps) {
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
      subtitle={formatAmountWithSymbol(holding.amount, holding.symbol)}
      title={holding.symbol}
      trailing={
        <View className="items-end gap-1">
          <Text weight="medium">{holding.valueUsd === null ? UNPRICED : formatUsd(holding.valueUsd)}</Text>
          {sinceClose === undefined ? (
            holding.change24hPct === null ? null : (
              <ChangeText className="text-label" percent={holding.change24hPct} />
            )
          ) : (
            <>
              <ChangeText className="text-label" percent={sinceClose.movePct} />
              <Text className="text-caption text-app-muted">{sinceClose.label}</Text>
            </>
          )}
        </View>
      }
    />
  )
}
