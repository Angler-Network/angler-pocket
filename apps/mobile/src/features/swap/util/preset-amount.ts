import type { SwapSide } from '@angler-pocket/shared'

import { maxAmountText } from './sell-limit'

/**
 * The amount a swap from a notification button starts with: a Buy spends the quick amount, a Sell sells the whole
 * position. Empty while the balance of a sell is not known, or when there is nothing to sell.
 */
export function presetAmountText(side: SwapSide, balance: number | null, quickBuyAmount: string): string {
  if (side === 'buy') return quickBuyAmount
  return balance !== null && balance > 0 ? maxAmountText(balance) : ''
}
