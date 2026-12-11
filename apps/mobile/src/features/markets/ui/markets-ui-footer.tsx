import { Linking, Pressable } from 'react-native'

import { Text } from '@/components/text'
import { links } from '@/config'

export function MarketsUiFooter() {
  return (
    <Pressable
      accessibilityLabel="Data by CoinGecko, opens coingecko.com"
      accessibilityRole="link"
      className="items-center px-4 py-4"
      hitSlop={8}
      onPress={() => void Linking.openURL(links.coingecko)}
    >
      <Text className="text-caption text-app-faint" weight="medium">
        Data by CoinGecko · prices from the largest Solana pool
      </Text>
    </Pressable>
  )
}
