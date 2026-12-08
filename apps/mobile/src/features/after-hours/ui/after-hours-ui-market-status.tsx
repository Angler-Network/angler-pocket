import type { MarketState } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import { formatMarketState } from '@/features/after-hours/util/market-label'

type AfterHoursUiMarketStatusProps = {
  market: MarketState
  /** When the state was computed, shown only for recorded data, whose state is not the state of now. */
  asOfLabel: string | null
}

/** The state of the exchange; the next open is in the time zone of the device. */
export function AfterHoursUiMarketStatus({ asOfLabel, market }: AfterHoursUiMarketStatusProps) {
  return (
    <View className="gap-0.5">
      <View className="flex-row items-center gap-1.5">
        <Icon colorClassName="accent-app-muted" name={market.isOpen ? 'sunny-outline' : 'moon-outline'} size={14} />
        <Text className="flex-1 text-xs text-app-muted" numberOfLines={1}>
          {formatMarketState(market)}
        </Text>
      </View>
      {asOfLabel === null ? null : (
        <Text className="pl-5 text-xs text-app-faint">Recorded data, as of {asOfLabel}</Text>
      )}
    </View>
  )
}
