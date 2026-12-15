import type { Portfolio } from '@angler-pocket/shared'

import { Card } from '@/components/ui/data/card'
import { ChangeText } from '@/components/ui/data/change-text'
import { Text } from '@/components/ui/text'
import { StatTile } from '@/components/ui/data/stat-tile'
import { getPricingStatus } from '@/features/portfolio/util/pricing-status'
import { formatUsd, formatUsdChange, UNPRICED } from '@/lib/format/format'

type PortfolioUiSummaryProps = {
  portfolio: Pick<Portfolio, 'change24hPct' | 'change24hUsd' | 'holdings' | 'totalValueUsd'>
}

function unpricedNote(count: number): string {
  return `Excludes ${count} unpriced ${count === 1 ? 'token' : 'tokens'}`
}

/** The total of the wallet as an Angler stat tile: label, the figure, the 24 h move under it. */
export function PortfolioUiSummary({ portfolio }: PortfolioUiSummaryProps) {
  const status = getPricingStatus(portfolio.holdings)
  const hasTotal = status.kind !== 'none'
  const showChange = (status.kind === 'partial' || status.kind === 'full') && portfolio.change24hPct !== null

  return (
    <Card className="gap-2 p-4">
      <StatTile
        delta={
          showChange && portfolio.change24hPct !== null ? (
            <>
              <ChangeText className="text-label" percent={portfolio.change24hPct} />
              <Text className="text-label text-app-muted">{formatUsdChange(portfolio.change24hUsd)} in 24h</Text>
            </>
          ) : undefined
        }
        label="Total value"
        size="display"
        value={hasTotal ? formatUsd(portfolio.totalValueUsd) : UNPRICED}
      />
      {status.kind === 'none' ? (
        <Text className="text-caption text-app-muted">
          Prices are unavailable right now. Balances are shown without value.
        </Text>
      ) : null}
      {status.kind === 'partial' ? (
        <Text className="text-caption text-app-muted">{unpricedNote(status.unpriced)}</Text>
      ) : null}
    </Card>
  )
}
