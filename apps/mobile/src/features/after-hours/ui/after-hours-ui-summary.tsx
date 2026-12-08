import type { AfterHoursItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { AfterHoursUiLiquidity } from '@/features/after-hours/ui/after-hours-ui-liquidity'
import { AfterHoursUiMarketStatus } from '@/features/after-hours/ui/after-hours-ui-market-status'
import { formatSinceClose } from '@/features/after-hours/util/market-label'
import { AfterHoursUiMoves } from '@/features/after-hours/ui/after-hours-ui-moves'

type AfterHoursUiSummaryProps = {
  asOfLabel: string | null
  item: AfterHoursItem
}

export function AfterHoursUiSummary({ asOfLabel, item }: AfterHoursUiSummaryProps) {
  return (
    <Card className="gap-3 p-4">
      <AfterHoursUiMarketStatus asOfLabel={asOfLabel} market={item.market} />
      <AfterHoursUiMoves
        sinceCloseLabel={formatSinceClose(item.closeBeforePublishAt)}
        sinceClosePct={item.moveSinceClosePct}
        sincePublishPct={item.moveSincePublishPct}
      />
      <View className="border-t border-app-hairline pt-3">
        <AfterHoursUiLiquidity liquidityUsd={item.token.liquidityUsd} />
      </View>
    </Card>
  )
}
