import type { SwapQuote } from '@angler-pocket/shared'

import { Card } from '@/components/ui/card'
import { Text } from '@/components/text'
import { StatTile } from '@/components/ui/stat-tile'
import { formatAmountWithSymbol } from '@/lib/amount-text'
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

/**
 * The result, as the receive panel of the Angler Trade swap card: what the user gets as a stat tile, the price per share
 * and the plain warnings under it.
 */
export function SwapUiGetCard({ price, quote, secondsLeft, symbol }: SwapUiGetCardProps) {
  return (
    <Card className="gap-3 p-4" testID="quote-summary">
      <StatTile label="You get, about" value={formatAmountWithSymbol(quote.receiveAmount, symbol)} />
      {price === null ? null : (
        <Text className="text-caption text-app-muted" style={MEASURE_GAP}>
          {price.priceLine}
        </Text>
      )}
      {price?.gapWarning == null ? null : <Text className="text-caption text-app-warn">{price.gapWarning}</Text>}
      {price?.impactWarning == null ? null : <Text className="text-caption text-app-warn">{price.impactWarning}</Text>}
      {secondsLeft === null || secondsLeft === 0 ? null : (
        <Text className="text-caption text-app-faint">{`Valid for ${secondsLeft}s. Your wallet shows it again.`}</Text>
      )}
    </Card>
  )
}
