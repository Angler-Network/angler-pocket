import { View } from 'react-native'

import { ChangeBadge } from '@/components/change-badge'
import { Text } from '@/components/text'
import { formatPrice } from '@/lib/format'

type TokenUiHeaderProps = {
  /** 24 h move in percent, or null while it is unknown. */
  change24hPct: number | null
  name: string
  /** A line under the price, for example the multiplier that the price was divided by. */
  note?: string | null
  priceUsd: number | null
  symbol: string
}

const UNPRICED = '—'

export function TokenUiHeader({ change24hPct, name, note = null, priceUsd, symbol }: TokenUiHeaderProps) {
  return (
    <View className="gap-1 px-1">
      <Text className="text-sm text-app-muted" weight="medium">
        {name} · {symbol}
      </Text>
      <Text className="text-metric-lg" weight="semibold">
        {priceUsd === null ? UNPRICED : formatPrice(priceUsd)}
      </Text>
      {note === null ? null : <Text className="text-xs text-app-faint">{note}</Text>}
      {change24hPct === null ? null : (
        <View className="flex-row items-center gap-2">
          <ChangeBadge percent={change24hPct} />
          <Text className="text-xs text-app-faint">24h</Text>
        </View>
      )}
    </View>
  )
}
