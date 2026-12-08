import type { Holding } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { SectionHeader } from '@/components/section-header'
import { PortfolioUiHoldingRow } from '@/features/portfolio/ui/portfolio-ui-holding-row'

export function PortfolioUiHoldingsList({ holdings }: { holdings: readonly Holding[] }) {
  return (
    <View className="gap-2">
      <SectionHeader title="Holdings" />
      <Card className="overflow-hidden">
        {holdings.length === 0 ? (
          <EmptyState
            description="This wallet holds no tokens we can show yet."
            icon="file-tray-outline"
            title="No holdings"
          />
        ) : (
          holdings.map((holding, index) => (
            <View className={index > 0 ? 'border-t border-app-hairline' : undefined} key={holding.mint}>
              <PortfolioUiHoldingRow holding={holding} />
            </View>
          ))
        )}
      </Card>
    </View>
  )
}
