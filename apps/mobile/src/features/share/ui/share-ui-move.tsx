import type { FirstPublicationMove } from '@angler-pocket/shared'
import { View } from 'react-native'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { Text } from '@/components/text'
import { PriceSince } from '@/components/ui/price-since'
import { formatPrice } from '@/lib/format'
import { formatUtcMoment } from '@/lib/utc-clock'

type ShareUiMoveProps = {
  ticker: string
  move: FirstPublicationMove
}

/**
 * The move of the token of the stock since the first publication, with the two closes it is made of, each with its time
 * in UTC, and the attribution of the price data.
 */
export function ShareUiMove({ move, ticker }: ShareUiMoveProps) {
  return (
    <View className="gap-1 px-4 py-4" testID="first-publication-move">
      <PriceSince changePct={move.changePct} since="since the first publication" />
      <Text className="text-caption text-app-muted">
        {`${ticker} token on Solana, one pool: ${formatPrice(move.priceAtFirstUsd)} at ${formatUtcMoment(move.atFirstAt)}, ${formatPrice(move.priceNowUsd)} at ${formatUtcMoment(move.nowAt)}. Close of the last minute with a trade before the first publication, and of the latest minute.`}
      </Text>
      <CoingeckoAttribution className="items-start py-1" label="Price data by CoinGecko API" />
    </View>
  )
}
