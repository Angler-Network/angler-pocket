import { Linking, Pressable } from 'react-native'

import { Text } from '@/components/text'
import { links } from '@/config'

export function CoingeckoAttribution() {
  return (
    <Pressable
      accessibilityLabel="Powered by CoinGecko API, opens coingecko.com"
      accessibilityRole="link"
      className="items-center py-3"
      hitSlop={8}
      onPress={() => void Linking.openURL(links.coingecko)}
    >
      <Text className="text-xs text-app-faint" weight="medium">
        Powered by CoinGecko API
      </Text>
    </Pressable>
  )
}
