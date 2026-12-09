import { View } from 'react-native'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { DemoChip } from '@/components/demo-chip'
import { Text } from '@/components/text'

export function AfterHoursUiIntro({ isDemo }: { isDemo: boolean }) {
  return (
    <View className="flex-row items-start justify-between gap-3 px-1">
      <View className="flex-1 gap-1">
        <Text className="text-sm text-app-muted">
          News about listed stocks that came out while their exchange was closed, and what the stock token did on
          Solana.
        </Text>
        <CoingeckoAttribution className="items-start py-0" />
      </View>
      {isDemo ? <DemoChip /> : null}
    </View>
  )
}
