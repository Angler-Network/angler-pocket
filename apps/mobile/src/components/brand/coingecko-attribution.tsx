import { Linking, Pressable } from 'react-native'

import { Text } from '@/components/ui/text'
import { links } from '@/config'
import { cn } from '@/lib/cn'

type CoingeckoAttributionProps = { className?: string; label?: string }

/** Centered with room around it by default; pass a class to place it under a header instead. */
export function CoingeckoAttribution({ className, label = 'Powered by CoinGecko API' }: CoingeckoAttributionProps) {
  return (
    <Pressable
      accessibilityLabel="Powered by CoinGecko API, opens coingecko.com"
      accessibilityRole="link"
      className={cn('items-center py-3', className)}
      hitSlop={8}
      onPress={() => void Linking.openURL(links.coingecko)}
    >
      <Text className="text-caption text-app-faint" weight="medium">
        {label}
      </Text>
    </Pressable>
  )
}
