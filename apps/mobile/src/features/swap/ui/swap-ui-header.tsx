import { View } from 'react-native'

import { Text } from '@/components/text'
import { TokenLogo } from '@/components/token-logo'
import { formatPrice } from '@/lib/format'

type SwapUiHeaderProps = {
  logoUrl: string | null
  /** The symbol of the stock token, for example NVDAx. */
  symbol: string
  priceUsd: number | null
  marketOpen: boolean
}

/** Under the title: which token it is, the price on the stock screen and whether Wall Street is trading. */
export function SwapUiHeader({ logoUrl, marketOpen, priceUsd, symbol }: SwapUiHeaderProps) {
  const parts = [
    symbol,
    priceUsd === null ? null : formatPrice(priceUsd),
    marketOpen ? 'Wall Street open' : 'Wall Street closed',
  ]

  return (
    <View className="flex-row items-center gap-3 px-1">
      <TokenLogo logoUrl={logoUrl} size="sm" symbol={symbol} />
      <Text className="flex-1 text-label text-app-muted" weight="medium">
        {parts.filter((part) => part !== null).join(' · ')}
      </Text>
    </View>
  )
}
