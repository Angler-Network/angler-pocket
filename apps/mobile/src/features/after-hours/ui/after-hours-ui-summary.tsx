import type { AfterHoursItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { AfterHoursUiLiquidity } from '@/features/after-hours/ui/after-hours-ui-liquidity'
import { AfterHoursUiMarketStatus } from '@/features/after-hours/ui/after-hours-ui-market-status'
import { moveBeforeArticle } from '@/features/after-hours/util/before-article'
import { formatSinceClose } from '@/features/after-hours/util/market-label'
import { AfterHoursUiMoves } from '@/features/after-hours/ui/after-hours-ui-moves'
import { AfterHoursUiThinChip } from '@/features/after-hours/ui/after-hours-ui-thin-chip'
import { AfterHoursUiScaling } from '@/features/after-hours/ui/after-hours-ui-scaling'

type AfterHoursUiSummaryProps = {
  asOfLabel: string | null
  item: AfterHoursItem
  /** The price shown at the top of the screen. */
  priceUsd: number | null
}

export function AfterHoursUiSummary({ asOfLabel, item, priceUsd }: AfterHoursUiSummaryProps) {
  return (
    <Card className="gap-3 p-4">
      <AfterHoursUiMarketStatus asOfLabel={asOfLabel} market={item.market} />
      <AfterHoursUiMoves
        beforeArticle={moveBeforeArticle(item)}
        sinceCloseLabel={formatSinceClose(item.market.lastCloseAt)}
        sinceClosePct={item.moveSinceLastClosePct}
        sincePublishPct={item.moveSincePublishPct}
      />
      <View className="gap-1 border-t border-app-hairline pt-3">
        <AfterHoursUiScaling priceUsd={priceUsd} token={item.token} />
        {item.thinLiquidity ? (
          <View className="flex-row">
            <AfterHoursUiThinChip />
          </View>
        ) : null}
        <AfterHoursUiLiquidity liquidityUsd={item.token.liquidityUsd} />
      </View>
    </Card>
  )
}
