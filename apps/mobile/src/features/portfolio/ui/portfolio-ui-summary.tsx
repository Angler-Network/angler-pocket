import type { Portfolio } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/ui/card'
import { ChangeText } from '@/components/change-text'
import { Text } from '@/components/text'
import { getPricingStatus } from '@/features/portfolio/util/pricing-status'
import { formatUsd, formatUsdChange, UNPRICED } from '@/lib/format'

type PortfolioUiSummaryProps = {
  portfolio: Pick<Portfolio, 'change24hPct' | 'change24hUsd' | 'holdings' | 'totalValueUsd'>
}

function unpricedNote(count: number): string {
  return `Excludes ${count} unpriced ${count === 1 ? 'token' : 'tokens'}`
}

export function PortfolioUiSummary({ portfolio }: PortfolioUiSummaryProps) {
  const status = getPricingStatus(portfolio.holdings)
  const hasTotal = status.kind !== 'none'
  const showChange = (status.kind === 'partial' || status.kind === 'full') && portfolio.change24hPct !== null

  return (
    <Card className="gap-2 p-4">
      <Text className="text-label text-app-muted" weight="medium">
        Total value
      </Text>
      <Text className="text-display" weight="semibold">
        {hasTotal ? formatUsd(portfolio.totalValueUsd) : UNPRICED}
      </Text>
      {showChange && portfolio.change24hPct !== null ? (
        <View className="flex-row items-center gap-2">
          <ChangeText className="text-label" percent={portfolio.change24hPct} />
          <Text className="text-label text-app-muted">{formatUsdChange(portfolio.change24hUsd)} in 24h</Text>
        </View>
      ) : null}
      {status.kind === 'none' ? (
        <Text className="text-label text-app-muted">
          Prices are unavailable right now. Balances are shown without value.
        </Text>
      ) : null}
      {status.kind === 'partial' ? (
        <Text className="text-label text-app-muted">{unpricedNote(status.unpriced)}</Text>
      ) : null}
    </Card>
  )
}
