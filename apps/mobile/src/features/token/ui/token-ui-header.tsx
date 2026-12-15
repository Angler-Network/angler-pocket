import { View } from 'react-native'

import { AddressText } from '@/components/ui/data/address-text'
import { ChangeText } from '@/components/ui/data/change-text'
import { Text } from '@/components/ui/text'
import { formatPrice, UNPRICED } from '@/lib/format/format'

type TokenUiHeaderProps = {
  /** What the move is measured over, for example "past week". */
  caption: string
  /** The line under the move, for example what the wallet holds of the token; null when it holds none. */
  holding: string | null
  /** Move over the selected range in percent, or null while it is unknown. */
  movePct: number | null
  /** True while the move of a new range loads: the row keeps its place, with a dash for the number. */
  moveLoading: boolean
  /** A line under the price, for example the multiplier that the price was divided by. */
  note?: string | null
  priceUsd: number | null
  mint: string
  /** Null for a token with no known symbol: the header shows its mint instead. */
  symbol: string | null
}

export function TokenUiHeader({
  caption,
  holding,
  mint,
  moveLoading,
  movePct,
  note = null,
  priceUsd,
  symbol,
}: TokenUiHeaderProps) {
  return (
    <View className="gap-1 px-1">
      {symbol === null ? (
        <AddressText address={mint} className="text-label" />
      ) : (
        <Text className="text-label text-app-muted" weight="medium">
          {symbol}
        </Text>
      )}
      <Text className="text-display" weight="semibold">
        {priceUsd === null ? UNPRICED : formatPrice(priceUsd)}
      </Text>
      {note === null ? null : <Text className="text-caption text-app-faint">{note}</Text>}
      {movePct === null && !moveLoading ? null : (
        <View className="flex-row items-center gap-2">
          {movePct === null ? (
            <Text className="text-label text-app-muted">{UNPRICED}</Text>
          ) : (
            <ChangeText className="text-label" percent={movePct} />
          )}
          <Text className="text-caption text-app-faint">{caption}</Text>
        </View>
      )}
      {holding === null ? null : (
        <Text className="text-label text-app-muted" weight="medium">
          {holding}
        </Text>
      )}
    </View>
  )
}
