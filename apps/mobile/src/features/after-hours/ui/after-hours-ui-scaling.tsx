import type { TokenizedStock } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Text } from '@/components/text'
import { formatPrice, UNPRICED } from '@/lib/format'
import { formatMultiplier, isScaled } from '@/lib/multiplier-label'

type Row = { label: string; value: string }

type AfterHoursUiScalingProps = {
  /** The price shown at the top of the screen, which the raw price is derived from. */
  priceUsd: number | null
  token: Pick<TokenizedStock, 'multiplier'>
}

/**
 * A Token-2022 stock with a scaled UI amount: its onchain price is per raw unit, so the price shown is that price divided
 * by the multiplier (a split or a dividend step). The raw price is the price shown times the multiplier, so the two rows
 * and the price at the top are from one moment and the division can be checked.
 */
export function AfterHoursUiScaling({ priceUsd, token }: AfterHoursUiScalingProps) {
  if (!isScaled(token)) return null
  const rawPriceUsd = priceUsd === null ? null : priceUsd * token.multiplier
  const rows: Row[] = [
    { label: 'Price adjusted by', value: `${formatMultiplier(token.multiplier)} · Token-2022` },
    {
      label: 'Onchain price per raw unit',
      value: rawPriceUsd === null ? UNPRICED : formatPrice(rawPriceUsd),
    },
  ]
  return (
    <View className="gap-1">
      {rows.map(({ label, value }) => (
        <View className="flex-row items-center justify-between" key={label}>
          <Text className="text-caption text-app-faint">{label}</Text>
          <Text className="text-caption text-app-muted" weight="medium">
            {value}
          </Text>
        </View>
      ))}
    </View>
  )
}
