import type { AfterHoursItem } from '@angler-pocket/shared'
import { Modal, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/button'
import { Text } from '@/components/text'
import { formatLiquidity } from '@/features/after-hours/util/format-liquidity'
import { formatAsOf } from '@/features/after-hours/util/market-label'
import { formatPrice, UNPRICED } from '@/lib/format'
import { isScaled } from '@/lib/multiplier-label'
import { formatStockSymbol } from '@/lib/stock-symbol'

const MULTIPLIER_DIGITS = 4
const GAP_DIGITS = 2

type AfterHoursUiInfoSheetProps = {
  item: AfterHoursItem
  /** Unix seconds of the latest price point of the chart; null while there is none. */
  lastPriceAt: number | null
  onClose: () => void
}

type Row = { label: string; value: string }

function priceRows({ item, lastPriceAt }: Pick<AfterHoursUiInfoSheetProps, 'item' | 'lastPriceAt'>): Row[] {
  const { allVenues, token } = item
  const rows: Row[] = [{ label: 'Source', value: 'Largest pool on Solana' }]
  if (isScaled(token) && token.rawPriceUsd !== null && token.priceUsd !== null) {
    rows.push({
      label: 'Pool price ÷ multiplier',
      value: `${formatPrice(token.rawPriceUsd)} ÷ ${token.multiplier.toFixed(MULTIPLIER_DIGITS)} = ${formatPrice(token.priceUsd)}`,
    })
  }
  rows.push({ label: 'Liquidity in the pool', value: formatLiquidity(token.liquidityUsd) })
  rows.push({
    label: 'Latest price point',
    value: lastPriceAt === null ? UNPRICED : formatAsOf(new Date(lastPriceAt * 1000).toISOString()),
  })
  if (allVenues !== undefined && token.priceUsd !== null) {
    const gapPct = (token.priceUsd / allVenues.priceUsd - 1) * 100
    rows.push({
      label: 'Pool against all venues',
      value: `${gapPct >= 0 ? '+' : ''}${gapPct.toFixed(GAP_DIGITS)}% (our calculation)`,
    })
  }
  return rows
}

/** Two short parts: what the token is, and how the price on the screen is made. */
export function AfterHoursUiInfoSheet({ item, lastPriceAt, onClose }: AfterHoursUiInfoSheetProps) {
  const { bottom } = useSafeAreaInsets()
  const symbol = formatStockSymbol(item.token.symbol, item.ticker)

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
                {item.token.name}”. It trades all week. Its price can differ from the share price, most of all when the
                exchange is closed.
              </Text>
            </View>
            <View className="gap-2">
              <Text className="text-title" weight="semibold">
                How this price is made
              </Text>
              {priceRows({ item, lastPriceAt }).map(({ label, value }) => (
                <View className="gap-0.5" key={label}>
                  <Text className="text-caption text-app-muted">{label}</Text>
                  <Text className="text-label" weight="medium">
                    {value}
                  </Text>
                </View>
              ))}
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
