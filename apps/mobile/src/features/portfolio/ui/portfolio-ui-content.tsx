import type { Holding, Portfolio } from '@angler-pocket/shared'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import type { ApiError } from '@/features/api/data-access/api-client'
import { ApiUiPending } from '@/features/api/ui/api-ui-pending'
import { ApiUiStaleNote } from '@/features/api/ui/api-ui-stale-note'
import { PortfolioUiEmpty } from '@/features/portfolio/ui/portfolio-ui-empty'
import { PortfolioUiHoldingsList } from '@/features/portfolio/ui/portfolio-ui-holdings-list'
import { PortfolioUiSummary } from '@/features/portfolio/ui/portfolio-ui-summary'
import type { HeldStock } from '@/features/portfolio/util/split-holdings'
import type { StocksFailure } from '@/features/portfolio/ui/portfolio-ui-holdings-list'

type PortfolioUiContentProps = {
  /** The last good portfolio; it stays on screen when a refresh fails. */
  portfolio: Portfolio | undefined
  /** The holdings in their two groups. */
  stocks: readonly HeldStock[]
  crypto: readonly Holding[]
  /** The latest failure, if any. */
  error: ApiError | null
  onRetry: () => void
  /** Offered by an empty wallet; null when there is no sample wallet to look at. */
  onSeeSample: (() => void) | null
  onBrowseStocks: () => void
  /** The Seeker row, shown under the total of a wallet that has holdings. */
  seekerCard: ReactNode
  /** Set when the stock prices did not load, so the holdings cannot be split into stocks and crypto. */
  stocksFailure: StocksFailure | null
}

export function PortfolioUiContent({
  crypto,
  error,
  onBrowseStocks,
  onRetry,
  onSeeSample,
  portfolio,
  seekerCard,
  stocks,
  stocksFailure,
}: PortfolioUiContentProps) {
  if (portfolio === undefined) {
    return <ApiUiPending error={error} label="Loading portfolio" onRetry={onRetry} subject="Your portfolio" />
  }
  if (portfolio.holdings.length === 0) {
    return <PortfolioUiEmpty onBrowseStocks={onBrowseStocks} onSeeSample={onSeeSample} />
  }

  return (
    <View className="gap-4">
      {error === null ? null : <ApiUiStaleNote />}
      <PortfolioUiSummary portfolio={portfolio} />
      {seekerCard}
      <PortfolioUiHoldingsList crypto={crypto} stocks={stocks} stocksFailure={stocksFailure} />
    </View>
  )
}
