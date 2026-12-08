import { Image, View } from 'react-native'

import { Text } from '@/components/text'

type TokenLogoProps = {
  logoUrl: string | null
  symbol: string
}

export function TokenLogo({ logoUrl, symbol }: TokenLogoProps) {
  return (
    <View className="size-10 items-center justify-center overflow-hidden rounded-full bg-app-chip">
      {logoUrl ? (
        <Image accessibilityIgnoresInvertColors className="size-10" source={{ uri: logoUrl }} />
      ) : (
        <Text className="text-sm text-app-muted" weight="semibold">
          {symbol.slice(0, 1).toUpperCase()}
        </Text>
      )}
    </View>
  )
}
