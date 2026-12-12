import type { AfterHoursItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Text } from '@/components/text'
import { formatPrice, formatUsdCompact } from '@/lib/format'

type AfterHoursUiVenuesProps = {
  /** CoinGecko's price across every tokenized venue; absent while the backend does not serve it. */
  venues: AfterHoursItem['allVenues']
}

/** The price on all tokenized venues, as a plain line under the story. It shows only when the data is there. */
export function AfterHoursUiVenues({ venues }: AfterHoursUiVenuesProps) {
  if (venues === undefined) return null

  return (
    <View className="gap-0.5 px-1" testID="all-venues">
      <Text className="text-label text-app-muted">
        All venues {formatPrice(venues.priceUsd)} · {venues.venueCount} venues · {formatUsdCompact(venues.volume24hUsd)}{' '}
        24h
      </Text>
      <Text className="text-caption text-app-faint">CoinGecko data for the stock on every tokenized venue</Text>
    </View>
  )
}
