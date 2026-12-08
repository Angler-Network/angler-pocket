import type { SwapSide } from '@angler-pocket/shared'

import { formatAmount } from '../../../lib/format'

/**
 * Why a swap that has a quote cannot be signed: the wallet does not hold what it spends. `held` is null when the balance
 * is not known. A balance that already covers the swap is not shown either: the backend refused the swap, and the cached
 * balance is older than its answer, so the text must not say "holds 12; needs 10".
 */
export function shortfallMessage({
  held,
  needed,
  side,
  symbol,
}: {
  held: number | null
  needed: number
  side: SwapSide
  symbol: string
}): string {
  const need = `${formatAmount(needed)} ${symbol}`
  const lead =
    held === null || held >= needed
      ? `Your wallet does not hold the ${need} this ${side} needs.`
      : `Your wallet holds ${formatAmount(held)} ${symbol}; this ${side} needs ${need}.`
  return `${lead} Signing needs a funded wallet.`
}
