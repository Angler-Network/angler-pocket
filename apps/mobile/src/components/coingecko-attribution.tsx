import { Linking, Pressable } from 'react-native'

import { Text } from '@/components/text'
import { links } from '@/config'
import { cn } from '@/lib/cn'

/** Centered with room around it by default; pass a class to place it under a header instead. */
export function CoingeckoAttribution({ className }: { className?: string }) {
  return (
    <Pressable
      accessibilityLabel="Powered by CoinGecko API, opens coingecko.com"
      accessibilityRole="link"
      className={cn('items-center py-3', className)}
      hitSlop={8}
      onPress={() => void Linking.openURL(links.coingecko)}
    >
      <Text className="text-xs text-app-faint" weight="medium">
        Powered by CoinGecko API
      </Text>
    </Pressable>
  )
}
