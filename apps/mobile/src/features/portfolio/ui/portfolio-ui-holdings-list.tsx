import type { Holding } from '@angler-pocket/shared'
import { View } from 'react-native'

import { PortfolioUiHoldingsCard } from '@/features/portfolio/ui/portfolio-ui-holdings-card'
import type { HeldStock } from '@/features/portfolio/util/split-holdings'

type PortfolioUiHoldingsListProps = {
  /** Held tokenized stocks, shown first with the move since the close. */
  stocks: readonly HeldStock[]
  crypto: readonly Holding[]
}

/** The wallet in two list cards: the stocks that trade after hours, with their move since the close, above the crypto. */
export function PortfolioUiHoldingsList({ crypto, stocks }: PortfolioUiHoldingsListProps) {
  return (
    <View className="gap-5">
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
          title="Crypto"
        />
      )}
    </View>
  )
}
