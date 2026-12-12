import type { StockSubject } from '@/features/after-hours/util/stock-subject'
import { View } from 'react-native'

import { Text } from '@/components/text'
import { formatGapPct } from '@/features/after-hours/util/format-gap'
import { formatPrice } from '@/lib/format'

type AfterHoursUiVenuesProps = {
  /** CoinGecko's price across every tokenized venue; null or absent when there is none. */
  venues: StockSubject['allVenues']
}

/** The price on all tokenized venues, as a plain line under the story. It shows only when the data is there. */
export function AfterHoursUiVenues({ venues }: AfterHoursUiVenuesProps) {
  if (venues === undefined || venues === null) return null

  return (
    <View className="gap-0.5 px-1" testID="all-venues">
      <Text className="text-label text-app-muted">
        All venues {formatPrice(venues.priceUsd)} · Solana pool {formatGapPct(venues.poolGapPct)}
      </Text>
      <Text className="text-caption text-app-faint">
        All venues is CoinGecko data for the stock. The pool gap is our calculation.
      </Text>
    </View>
  )
}
