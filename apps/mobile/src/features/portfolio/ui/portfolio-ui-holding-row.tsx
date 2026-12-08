import type { Holding } from '@angler-pocket/shared'
import { View } from 'react-native'

import { ChangeBadge } from '@/components/change-badge'
import { ListRow } from '@/components/list-row'
import { Text } from '@/components/text'
import { TokenLogo } from '@/components/token-logo'
import { formatAmount, formatUsd } from '@/lib/format'

const UNPRICED = '—'

export function PortfolioUiHoldingRow({ holding }: { holding: Holding }) {
  return (
    <ListRow
      leading={<TokenLogo logoUrl={holding.logoUrl} symbol={holding.symbol} />}
      subtitle={`${formatAmount(holding.amount)} ${holding.symbol}`}
      title={holding.symbol}
      trailing={
        <View className="items-end gap-1">
          <Text weight="medium">{holding.valueUsd === null ? UNPRICED : formatUsd(holding.valueUsd)}</Text>
          {holding.change24hPct === null ? null : <ChangeBadge percent={holding.change24hPct} />}
        </View>
      }
    />
  )
}
