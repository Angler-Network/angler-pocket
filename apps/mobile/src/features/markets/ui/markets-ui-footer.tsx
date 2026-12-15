import { View } from 'react-native'

import { CoingeckoLogoAttribution } from '@/components/brand/coingecko-logo-attribution'
import { Text } from '@/components/ui/text'

export function MarketsUiFooter() {
  return (
    <View className="items-center px-4 py-2">
      <CoingeckoLogoAttribution />
      <Text className="text-caption text-app-faint">Prices from the largest Solana pool</Text>
    </View>
  )
}
