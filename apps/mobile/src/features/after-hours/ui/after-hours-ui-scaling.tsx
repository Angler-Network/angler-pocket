import type { TokenizedStock } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Text } from '@/components/text'
import { formatMultiplier, isScaled } from '@/features/after-hours/util/multiplier-label'
import { formatPrice, UNPRICED } from '@/lib/format'

type Row = { label: string; value: string }

/**
 * A Token-2022 stock with a scaled UI amount: its onchain price is per raw unit, so the price shown is that price divided
 * by the multiplier (a split or a dividend step). The raw price and the multiplier are here, so the division can be checked.
 */
export function AfterHoursUiScaling({ token }: { token: TokenizedStock }) {
  if (!isScaled(token)) return null
  const rows: Row[] = [
    { label: 'Price adjusted by', value: `${formatMultiplier(token.multiplier)} · Token-2022` },
    {
      label: 'Onchain price per raw unit',
      value: token.rawPriceUsd === null ? UNPRICED : formatPrice(token.rawPriceUsd),
    },
  ]
  return (
    <View className="gap-1">
      {rows.map(({ label, value }) => (
        <View className="flex-row items-center justify-between" key={label}>
          <Text className="text-xs text-app-faint">{label}</Text>
          <Text className="text-xs text-app-muted" weight="medium">
            {value}
          </Text>
        </View>
      ))}
    </View>
  )
}
