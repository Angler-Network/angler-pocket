import type { SwapQuote } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import { formatAmount } from '@/lib/format'
import type { QuotePrice } from '@/features/swap/util/quote-price'

type SwapUiGetCardProps = {
  quote: SwapQuote
  /** The symbol of the token that comes in. */
  symbol: string
  price: QuotePrice | null
  /** Whole seconds until the quote expires; null when it does not (a refused quote, which has no transaction). */
  secondsLeft: number | null
}

// A line of text that fills its box to the pixel is measured on two lines and drawn on one on Android, which leaves a blank
// line under it; one dp of negative margin on the right is enough.
const MEASURE_GAP = { marginRight: -1 } as const

/** The result: what the user gets, at what price per share, and the two plain warnings. */
export function SwapUiGetCard({ price, quote, secondsLeft, symbol }: SwapUiGetCardProps) {
  return (
    <Card className="gap-2 p-4" testID="quote-summary">
      <Text className="text-label text-app-muted" weight="medium">
        You get, about
      </Text>
      <Text className="text-title" style={MEASURE_GAP} weight="semibold">
        {`${formatAmount(quote.receiveAmount)} ${symbol}`}
      </Text>
      {price === null ? null : (
        <Text className="text-label text-app-muted" style={MEASURE_GAP}>
          {price.priceLine}
        </Text>
      )}
      <View className="gap-1">
        {price?.gapWarning == null ? null : <Text className="text-label text-app-warn">{price.gapWarning}</Text>}
        {price?.impactWarning == null ? null : <Text className="text-label text-app-warn">{price.impactWarning}</Text>}
      </View>
      {secondsLeft === null || secondsLeft === 0 ? null : (
        <Text className="text-caption text-app-faint">{`Valid for ${secondsLeft}s. Your wallet shows it again.`}</Text>
      )}
    </Card>
  )
}
