import { View } from 'react-native'

import { ChangeText } from '@/components/ui/data/change-text'
import { Text } from '@/components/ui/text'
import { formatPrice, UNPRICED } from '@/lib/format/format'

type AfterHoursUiQuoteProps = {
  priceUsd: number | null
  /** The move over the range, in percent; null when unknown. */
  movePct: number | null
  /** What the move is measured over, for example "since Fri close"; a time while a finger is on the chart. */
  caption: string
}

/** One price and one move next to it. */
export function AfterHoursUiQuote({ caption, movePct, priceUsd }: AfterHoursUiQuoteProps) {
  return (
    <View className="gap-1 px-1">
      <Text className="text-display" weight="semibold">
        {priceUsd === null ? UNPRICED : formatPrice(priceUsd)}
      </Text>
      <View className="flex-row flex-wrap items-baseline gap-x-2">
        <ChangeText percent={movePct} />
        <Text className="text-label text-app-muted" weight="medium">
          {caption}
        </Text>
      </View>
    </View>
  )
}
