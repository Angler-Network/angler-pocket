import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { TokenLogo } from '@/components/brand/token-logo'
import { formatPrice } from '@/lib/format/format'
import { formatUtcClock } from '@/lib/market/utc-clock'

type SwapUiHeaderProps = {
  logoUrl: string | null
  /** The symbol of the stock token, for example NVDAx. */
  symbol: string
  priceUsd: number | null
  marketOpen: boolean
  /** The moment of that price; null while it is not known. */
  asOf: string | undefined
}

/** Under the title: which token it is, the price on the stock screen and whether Wall Street is trading, with the source of that price and the time it is from. */
export function SwapUiHeader({ asOf, logoUrl, marketOpen, priceUsd, symbol }: SwapUiHeaderProps) {
  const parts = [
    symbol,
    priceUsd === null ? null : formatPrice(priceUsd),
    marketOpen ? 'Wall Street open' : 'Wall Street closed',
  ]

  return (
    <View className="flex-row items-center gap-3 px-1">
      <TokenLogo logoUrl={logoUrl} size="sm" symbol={symbol} />
      <View className="min-w-0 flex-1">
        <Text className="text-label text-app-muted" weight="medium">
          {parts.filter((part) => part !== null).join(' · ')}
        </Text>
        <Text className="text-caption text-app-faint" testID="price-source">
          {asOf === undefined
            ? 'Price data by CoinGecko'
            : `Price data by CoinGecko, ${formatUtcClock(Date.parse(asOf))}`}
        </Text>
      </View>
    </View>
  )
}
