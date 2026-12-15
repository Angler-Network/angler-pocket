import { useState } from 'react'
import { Image, View } from 'react-native'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'

type TokenLogoProps = {
  logoUrl: string | null
  /** 40 dp by default; `sm` is 36 dp, for a row of a list; `xs` is 18 dp, beside the source of a headline. */
  size?: 'xs' | 'sm' | 'md'
  symbol: string
}

const sizeClass = { xs: 'size-[18px]', sm: 'size-9', md: 'size-10' } as const

export function TokenLogo({ logoUrl, size = 'md', symbol }: TokenLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = logoUrl !== null && logoUrl !== failedUrl

  return (
    <View className={cn(sizeClass[size], 'items-center justify-center overflow-hidden rounded-full bg-app-chip')}>
      {showImage ? (
        <Image
          accessibilityIgnoresInvertColors
          className={sizeClass[size]}
          onError={() => setFailedUrl(logoUrl)}
          source={{ uri: logoUrl }}
        />
      ) : (
        <Text className={size === 'xs' ? 'text-[10px] text-app-muted' : 'text-label text-app-muted'} weight="semibold">
          {symbol.slice(0, 1).toUpperCase()}
        </Text>
      )}
    </View>
  )
}
