import type { FirstPublicationMove } from '@angler-pocket/shared'
import { View } from 'react-native'

import { CoingeckoAttribution } from '@/components/brand/coingecko-attribution'
import { Text } from '@/components/ui/text'
import { PriceSince } from '@/components/ui/data/price-since'
import { formatPrice } from '@/lib/format/format'
import { formatUtcWindow } from '@/lib/market/utc-clock'

type ShareUiMoveProps = {
  ticker: string
  move: FirstPublicationMove
}

/**
 * The move of the token of the stock since the first publication, with the window it covers in UTC next to it, the two
 * closes it is made of, and the attribution of the price data.
 */
export function ShareUiMove({ move, ticker }: ShareUiMoveProps) {
  return (
    <View className="gap-1 px-4 py-4" testID="first-publication-move">
      <PriceSince changePct={move.changePct} since={formatUtcWindow(move.atFirstAt, move.nowAt)} />
      <Text className="text-caption text-app-muted">
        {`${ticker} token on Solana, one pool: ${formatPrice(move.priceAtFirstUsd)} at the start, ${formatPrice(move.priceNowUsd)} at the end. The start is the close of the last minute with a trade before the first publication; the end is the latest minute.`}
      </Text>
      <CoingeckoAttribution className="items-start py-1" label="Price data by CoinGecko API" />
    </View>
  )
}
