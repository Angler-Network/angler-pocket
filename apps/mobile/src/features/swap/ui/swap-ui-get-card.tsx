import type { SwapQuote } from '@angler-pocket/shared'

import { Card } from '@/components/ui/data/card'
import { Text } from '@/components/ui/text'
import { DetailBox, DetailRow } from '@/components/ui/data/detail-row'
import { StatTile } from '@/components/ui/data/stat-tile'
import { formatAmountWithSymbol } from '@/features/swap/util/amount/amount-text'
import { formatUtcClock } from '@/lib/market/utc-clock'
import { quoteAgeLine, slippageText } from '@/features/swap/util/quote/quote-terms'
import type { QuotePrice } from '@/features/swap/util/quote/quote-price'

type SwapUiGetCardProps = {
  quote: SwapQuote
  /** The symbol of the token that comes in. */
  symbol: string
  price: QuotePrice | null
  /** Whole seconds until the quote expires; null when it does not (a refused quote, which has no transaction). */
  secondsLeft: number | null
  /** How long a quote holds, counted from its arrival; the age on screen is this minus `secondsLeft`. */
  ttlSeconds: number | null
  /** Epoch ms the quote was asked for: a quote with no transaction has no age to count down, but it has a time. */
  quotedAtMs: number
}

// A line of text that fills its box to the pixel is measured on two lines and drawn on one on Android, which leaves a blank
// line under it; one dp of negative margin on the right is enough.
const MEASURE_GAP = { marginRight: -1 } as const

/**
 * The result, as the receive panel of the Angler Trade swap card: what the user gets as a stat tile, the price per share
 * and the plain warnings under it.
 */
export function SwapUiGetCard({ price, quote, quotedAtMs, secondsLeft, symbol, ttlSeconds }: SwapUiGetCardProps) {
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
      <DetailBox>
        <DetailRow label="At least" value={formatAmountWithSymbol(quote.minReceiveAmount, symbol)} />
        <DetailRow label="Slippage allowed" value={slippageText(quote.slippageBps)} />
      </DetailBox>
      <Text className="text-caption text-app-faint" testID="quote-age">
        {secondsLeft === null || ttlSeconds === null
          ? `Quoted ${formatUtcClock(quotedAtMs)}. It has no transaction to sign until the wallet holds enough.`
          : `${quoteAgeLine(ttlSeconds, secondsLeft)}. Your wallet shows it again.`}
      </Text>
    </Card>
  )
}
