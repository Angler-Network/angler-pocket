import { View } from 'react-native'

import { ChangeText } from '@/components/change-text'
import { Text } from '@/components/text'
import { formatPrice, UNPRICED } from '@/lib/format'

type TokenUiHeaderProps = {
  /** 24 h move in percent, or null while it is unknown. */
  change24hPct: number | null
  name: string
  /** A line under the price, for example the multiplier that the price was divided by. */
  note?: string | null
  priceUsd: number | null
  symbol: string
}

export function TokenUiHeader({ change24hPct, name, note = null, priceUsd, symbol }: TokenUiHeaderProps) {
  return (
    <View className="gap-1 px-1">
      <Text className="text-label text-app-muted" weight="medium">
        {name} · {symbol}
      </Text>
      <Text className="text-display" weight="semibold">
        {priceUsd === null ? UNPRICED : formatPrice(priceUsd)}
      </Text>
      {note === null ? null : <Text className="text-caption text-app-faint">{note}</Text>}
      {change24hPct === null ? null : (
        <View className="flex-row items-center gap-2">
          <ChangeText className="text-label" percent={change24hPct} />
          <Text className="text-caption text-app-faint">24h</Text>
        </View>
      )}
    </View>
  )
}
