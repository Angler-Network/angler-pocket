import type { Holding } from '@angler-pocket/shared'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { SectionHeader } from '@/components/section-header'
import type { ApiError } from '@/features/api/data-access/api-client'
import { ApiUiError } from '@/features/api/ui/api-ui-error'
import { PortfolioUiHoldingRow } from '@/features/portfolio/ui/portfolio-ui-holding-row'
import type { HeldStock } from '@/features/portfolio/util/split-holdings'
import { formatSinceCloseLabel } from '@/features/markets/util/news-line'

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

function Group({ children, title }: { children: ReactNode; title: string }) {
  return (
    <View className="gap-2">
      <SectionHeader title={title} />
      <Card className="overflow-hidden">{children}</Card>
    </View>
  )
}

const divided = (index: number) => (index > 0 ? 'border-t border-app-hairline' : undefined)

/** The wallet in two groups: the stocks that trade after hours above the crypto. */
export function PortfolioUiHoldingsList({ crypto, stocks, stocksFailure }: PortfolioUiHoldingsListProps) {
  return (
    <View className="gap-5">
      {stocksFailure === null ? null : (
        <View className="gap-2">
          <SectionHeader title="Your stocks, after hours" />
          <ApiUiError error={stocksFailure.error} onRetry={stocksFailure.onRetry} subject="Stock prices" />
        </View>
      )}
      {stocks.length === 0 ? null : (
        <Group title="Your stocks, after hours">
          {stocks.map(({ holding, move }, index) => (
            <View className={divided(index)} key={holding.mint}>
              <PortfolioUiHoldingRow
                holding={holding}
                sinceClose={{ movePct: move.movePct, label: formatSinceCloseLabel(move.lastCloseAt) }}
              />
            </View>
          ))}
        </Group>
      )}
      {crypto.length === 0 ? null : (
        <Group title={stocksFailure === null ? 'Crypto' : 'Tokens'}>
          {crypto.map((holding, index) => (
            <View className={divided(index)} key={holding.mint}>
              <PortfolioUiHoldingRow holding={holding} />
            </View>
          ))}
        </Group>
      )}
    </View>
  )
}
