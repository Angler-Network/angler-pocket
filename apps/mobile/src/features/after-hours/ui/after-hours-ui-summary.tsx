import type { AfterHoursItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { AfterHoursUiLiquidity } from '@/features/after-hours/ui/after-hours-ui-liquidity'
import { AfterHoursUiMarketStatus } from '@/features/after-hours/ui/after-hours-ui-market-status'
import { AfterHoursUiMoves } from '@/features/after-hours/ui/after-hours-ui-moves'

export function AfterHoursUiSummary({ item }: { item: AfterHoursItem }) {
  return (
    <Card className="gap-3 p-4">
      <AfterHoursUiMarketStatus market={item.market} />
      <AfterHoursUiMoves sinceClosePct={item.moveSinceClosePct} sincePublishPct={item.moveSincePublishPct} />
      <View className="border-t border-app-hairline pt-3">
        <AfterHoursUiLiquidity liquidityUsd={item.token.liquidityUsd} />
      </View>
    </Card>
  )
}
