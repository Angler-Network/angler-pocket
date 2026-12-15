import { Modal, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import { explainPrice } from '@/features/after-hours/util/price-explainer'
import type { StockSubject } from '@/features/after-hours/util/stock-subject'
import { isScaled } from '@/lib/format/multiplier-label'
import { formatStockSymbol } from '@/lib/market/stock-symbol'

type AfterHoursUiInfoSheetProps = {
  item: StockSubject
  /** The price in the header and the time of its point: the sheet explains this price. */
  price: { priceUsd: number | null; time: number | null }
  /** The moment of the feed that the liquidity and the all-venue gap come from. */
  feedAsOf: string | null
  onClose: () => void
}

/** Two short parts: what the token is, and how the price on the screen is made. */
export function AfterHoursUiInfoSheet({ feedAsOf, item, onClose, price }: AfterHoursUiInfoSheetProps) {
  const { bottom } = useSafeAreaInsets()
  const symbol = formatStockSymbol(item.token.symbol, item.ticker)
  const { feedNote, rows } = explainPrice(item, price, feedAsOf)

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible>
      <View className="flex-1 justify-end bg-black/60">
        <Pressable accessibilityLabel="Close" className="flex-1" onPress={onClose} />
        <View
          className="max-h-[80%] rounded-t-card border border-app-hairline bg-app-card pt-6"
          style={{ paddingBottom: bottom + 16 }}
          testID="price-info-sheet"
        >
          <ScrollView contentContainerClassName="gap-5 px-4 pb-2">
            <View className="gap-1">
              <Text className="text-title" weight="semibold">
                What is {symbol}
              </Text>
              <Text className="text-body text-app-muted">
                {symbol} is a token on Solana that tracks one {item.company} share. CoinGecko lists it as “
                {item.token.name}”. It trades around the clock, every day. Its price can differ from the share price,
                most of all when the exchange is closed.
              </Text>
            </View>
            <View className="gap-2">
              <Text className="text-title" weight="semibold">
                How this price is made
              </Text>
              {rows.map(({ label, value }) => (
                <View className="gap-0.5" key={label}>
                  <Text className="text-caption text-app-muted">{label}</Text>
                  <Text className="text-label" weight="medium">
                    {value}
                  </Text>
                </View>
              ))}
              <Text className="text-caption text-app-muted">
                Every “since close” move is measured from the pool price on Solana at the market close: the hourly price
                of the largest pool that ends at the close. It is not the official closing price of the exchange.
              </Text>
              {feedNote === null ? null : <Text className="text-caption text-app-muted">{feedNote}</Text>}
              {isScaled(item.token) ? (
                <Text className="text-caption text-app-muted">
                  The issuer sets the multiplier in the Token-2022 settings of the token, for splits and dividends. The
                  price shown is for one share.
                </Text>
              ) : null}
            </View>
          </ScrollView>
          <View className="px-4 pt-3">
            <Button onPress={onClose} testID="price-info-close" variant="outline">
              Done
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  )
}
