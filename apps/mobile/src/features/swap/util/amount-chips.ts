import type { SwapSide } from '@angler-pocket/shared'

import { maxAmountText } from './sell-limit'

const PERCENT = 100
const WHOLE_POSITION = 100

type ChipSpec = {
  /** Plain, for the test id: the dollars of a buy chip, the percent of a sell chip. */
  id: string
  label: string
  /** The amount, in the units that are spent. */
  amount: string
}

/**
 * The amount chips of the screen: whole dollars of the quote token on a buy, shares as a share of the holding on a sell
 * (the last one is the whole position, "Max"). A sell with nothing to sell has none.
 */
export function amountChips({
  balance,
  buyAmounts,
  sellPercents,
  side,
}: {
  side: SwapSide
  balance: number | null
  buyAmounts: readonly string[]
  sellPercents: readonly number[]
}): ChipSpec[] {
  if (side === 'buy') return buyAmounts.map((amount) => ({ id: amount, label: `$${amount}`, amount }))
  if (balance === null || balance <= 0) return []
  return sellPercents.map((percent) => ({
    id: String(percent),
    label: percent === WHOLE_POSITION ? 'Max' : `${percent}%`,
    amount: maxAmountText((balance * percent) / PERCENT),
  }))
}
