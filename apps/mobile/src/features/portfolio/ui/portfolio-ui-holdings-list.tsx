import type { Holding } from '@angler-pocket/shared'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Card } from '@/components/ui/card'
import { SectionHeader } from '@/components/section-header'
import { PortfolioUiHoldingRow } from '@/features/portfolio/ui/portfolio-ui-holding-row'
import type { HeldStock } from '@/features/portfolio/util/split-holdings'
import { formatSinceCloseLabel } from '@/features/markets/util/news-line'

type PortfolioUiHoldingsListProps = {
  /** Held tokenized stocks, shown first with the move since the close. */
  stocks: readonly HeldStock[]
  crypto: readonly Holding[]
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
export function PortfolioUiHoldingsList({ crypto, stocks }: PortfolioUiHoldingsListProps) {
  return (
    <View className="gap-5">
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
        <Group title="Crypto">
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
