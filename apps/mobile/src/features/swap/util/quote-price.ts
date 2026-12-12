import type { SwapQuote, SwapSide } from '@angler-pocket/shared'

import { formatPercent } from '../../../lib/change'
import { formatPrice } from '../../../lib/format'

const PERCENT = 100
// A gap from one percent up reads with one decimal ("2.0%"); under it two keep "0.05%" from rounding to nothing.
const ONE_DECIMAL_FROM = 1

type QuotePriceInput = {
  quote: SwapQuote
  side: SwapSide
  /** The symbol of the stock, for example NVDAx. */
  symbol: string
  /** The price per share the stock screen shows; null when the feed has none. */
  shownPriceUsd: number | null
  marketOpen: boolean
  /** Percent. A trade that costs this much more than the shown price (or pays this much less) is warned about. */
  warnGapPct: number
}

export type QuotePrice = {
  /** "1 NVDAx = $127.88 · 0.05% above the pool price". */
  priceLine: string
  /** The trade costs more than the price shown, by more than the threshold. */
  gapWarning: string | null
  /** The size of the trade moves the price against the user. */
  impactWarning: string | null
}

/**
 * The dollars that one share costs (a buy) or pays (a sell) at this quote. Both amounts of the quote are in the units a wallet
 * shows (the multiplier of the stock is applied), so the quotient is a price per share like the one on the stock screen.
 */
export function pricePerShare(quote: SwapQuote, side: SwapSide): number | null {
  const [dollars, shares] =
    side === 'buy' ? [quote.spendAmount, quote.receiveAmount] : [quote.receiveAmount, quote.spendAmount]
  return dollars > 0 && shares > 0 ? dollars / shares : null
}

function formatGap(percent: number): string {
  const size = Math.abs(percent)
  return `${size.toFixed(size >= ONE_DECIMAL_FROM ? 1 : 2)}%`
}

function gapText(gapPct: number): string {
  if (Number(Math.abs(gapPct).toFixed(2)) === 0) return 'at the pool price'
  return `${formatGap(gapPct)} ${gapPct > 0 ? 'above' : 'below'} the pool price`
}

/**
 * What the user pays per share, and how far that is from the price on the stock screen. Two warnings, kept apart because they
 * have different causes: the gap is a spread that does not depend on the amount, the impact is the size of the trade against
 * the depth of the route. "A smaller amount costs less" is advice only for the second, and only when the impact explains the
 * whole gap: a router can report an impact for a trade whose cost is the same at every size.
 */
export function describeQuotePrice({
  marketOpen,
  quote,
  shownPriceUsd,
  side,
  symbol,
  warnGapPct,
}: QuotePriceInput): QuotePrice | null {
  const price = pricePerShare(quote, side)
  if (price === null) return null
  const gapPct = shownPriceUsd === null ? null : (price / shownPriceUsd - 1) * PERCENT
  const priceText = `1 ${symbol} = ${formatPrice(price)}`
  // Above the shown price costs a buyer and pays a seller: what matters is the direction against the user.
  const costPct = gapPct === null ? 0 : side === 'buy' ? gapPct : -gapPct

  const gapWarning =
    costPct >= warnGapPct
      ? `${side === 'buy' ? `You pay ${formatGap(costPct)} more` : `You get ${formatGap(costPct)} less`} than the price shown.${marketOpen ? '' : ' Spreads are wider while the market is closed.'}`
      : null
  const impactWarning =
    quote.highPriceImpact && quote.priceImpactPct !== null
      ? `This trade moves the price by ${formatPercent(quote.priceImpactPct)}, so you get less than the market price.${quote.priceImpactPct >= costPct ? ' A smaller amount costs less.' : ''}`
      : null

  return {
    priceLine: gapPct === null ? priceText : `${priceText} · ${gapText(gapPct)}`,
    gapWarning,
    impactWarning,
  }
}
