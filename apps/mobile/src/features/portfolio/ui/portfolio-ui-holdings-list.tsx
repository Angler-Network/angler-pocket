import type { Holding } from '@angler-pocket/shared'
import { View } from 'react-native'

import type { ApiError } from '@/features/api/data-access/api-client'
import { ApiUiError } from '@/features/api/ui/api-ui-error'
import { PortfolioUiHoldingsCard } from '@/features/portfolio/ui/portfolio-ui-holdings-card'
import type { HeldStock } from '@/features/portfolio/util/split-holdings'

export type StocksFailure = { error: ApiError; onRetry: () => void }

type PortfolioUiHoldingsListProps = {
  /** Held tokenized stocks, shown first with the move since the close. */
  stocks: readonly HeldStock[]
  crypto: readonly Holding[]
  /**
   * Set when the stock prices did not load: the stocks group shows the error, and the rest is listed as "Tokens", since
   * a held stock cannot be told from a coin then.
   */
  stocksFailure: StocksFailure | null
}

/** The wallet in two list cards: the stocks that trade after hours, with their move since the close, above the crypto. */
export function PortfolioUiHoldingsList({ crypto, stocks, stocksFailure }: PortfolioUiHoldingsListProps) {
  return (
    <View className="gap-4">
      {stocksFailure === null ? null : (
        <ApiUiError error={stocksFailure.error} onRetry={stocksFailure.onRetry} subject="Stock prices" />
      )}
      {stocks.length === 0 ? null : (
        <PortfolioUiHoldingsCard
          lines={stocks.map(({ holding, move }) => ({ holding, movePct: move.movePct }))}
          moveLabel="Since close"
          title="Your stocks, after hours"
        />
      )}
      {crypto.length === 0 ? null : (
        <PortfolioUiHoldingsCard
          lines={crypto.map((holding) => ({ holding, movePct: holding.change24hPct }))}
          moveLabel="24h"
          title={stocksFailure === null ? 'Crypto' : 'Tokens'}
        />
      )}
    </View>
  )
}
