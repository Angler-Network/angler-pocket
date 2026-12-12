import type { Holding } from '@angler-pocket/shared'

import { formatAmount, formatUsdWhole } from '../../../lib/format'

/** "You hold 1.86M GRASS · $602,710"; without the value while the token has no price. */
export function holdingLine({ amount, symbol, valueUsd }: Pick<Holding, 'amount' | 'symbol' | 'valueUsd'>): string {
  const held = `You hold ${formatAmount(amount)} ${symbol}`
  return valueUsd === null ? held : `${held} · ${formatUsdWhole(valueUsd)}`
}
