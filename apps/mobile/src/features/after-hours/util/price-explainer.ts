import type { AfterHoursItem } from '@angler-pocket/shared'

import { formatPrice, UNPRICED } from '../../../lib/format/format'
import { isScaled } from '../../../lib/format/multiplier-label'
import { formatChange } from '../../../lib/format/change'
import { formatLiquidity } from './format-liquidity'
import { formatAsOf } from './market/market-label'

const MULTIPLIER_DIGITS = 4
const SAME_MOMENT_MS = 5 * 60 * 1000

type ExplainerRow = { label: string; value: string }

type PriceShown = {
  /** The price in the header of the screen: the one the sheet explains. */
  priceUsd: number | null
  /** Unix seconds of the trade that price is from; null while it is the price of the feed item. */
  time: number | null
}

type Explainer = { rows: ExplainerRow[]; feedNote: string | null }

/**
 * The rows of "How this price is made", for the price in the header and no other: its pool price is that price times the
 * multiplier, and its time is the time of that point. The liquidity and the gap to the all-venue price come from the feed
 * item; when the feed is from another moment than the price, the note under the rows says when.
 */
export function explainPrice(
  { allVenues, token }: Pick<AfterHoursItem, 'allVenues' | 'token'>,
  price: PriceShown,
  feedAsOf: string | null,
  timeZone?: string,
): Explainer {
  const priceAt = price.time === null ? feedAsOf : new Date(price.time * 1000).toISOString()
  const rows: ExplainerRow[] = [{ label: 'Source', value: 'Largest pool on Solana' }]
  if (isScaled(token) && price.priceUsd !== null) {
    rows.push({
      label: 'Pool price ÷ multiplier',
      value: `${formatPrice(price.priceUsd * token.multiplier)} ÷ ${token.multiplier.toFixed(MULTIPLIER_DIGITS)} = ${formatPrice(price.priceUsd)}`,
    })
  }
  rows.push({
    label: 'Price shown, as of',
    value: priceAt === null ? UNPRICED : formatAsOf(priceAt, timeZone),
  })
  rows.push({ label: 'Liquidity in the pool', value: formatLiquidity(token.liquidityUsd) })
  if (allVenues !== undefined && allVenues !== null) {
    rows.push({ label: 'Pool against all venues', value: `${formatChange(allVenues.poolGapPct)} (our calculation)` })
  }
  const apart =
    feedAsOf !== null && priceAt !== null && Math.abs(Date.parse(feedAsOf) - Date.parse(priceAt)) >= SAME_MOMENT_MS
  return {
    rows,
    feedNote:
      apart && feedAsOf !== null
        ? `The liquidity and the gap to all venues are from ${formatAsOf(feedAsOf, timeZone)}.`
        : null,
  }
}
