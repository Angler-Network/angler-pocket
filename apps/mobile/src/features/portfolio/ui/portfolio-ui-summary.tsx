import type { Portfolio } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { ChangeBadge } from '@/components/change-badge'
import { Text } from '@/components/text'
import { formatUsd, formatUsdChange } from '@/lib/format'

type PortfolioUiSummaryProps = {
  portfolio: Pick<Portfolio, 'change24hPct' | 'change24hUsd' | 'holdings' | 'totalValueUsd'>
}

export function PortfolioUiSummary({ portfolio }: PortfolioUiSummaryProps) {
  const hasPrices = portfolio.holdings.some((holding) => holding.valueUsd !== null)

  return (
    <Card className="gap-2 p-4">
      <Text className="text-sm text-app-muted" weight="medium">
        Total value
      </Text>
      {hasPrices ? (
        <>
          <Text className="text-3xl" weight="bold">
            {formatUsd(portfolio.totalValueUsd)}
          </Text>
          {portfolio.change24hPct === null ? null : (
            <View className="flex-row items-center gap-2">
              <ChangeBadge percent={portfolio.change24hPct} />
              <Text className="text-sm text-app-muted">{formatUsdChange(portfolio.change24hUsd)} in 24 h</Text>
            </View>
          )}
        </>
      ) : (
        <>
          <Text className="text-3xl" weight="bold">
            —
          </Text>
          <Text className="text-sm text-app-muted">
            Prices are unavailable right now. Balances are shown without value.
          </Text>
        </>
      )}
    </Card>
  )
}
