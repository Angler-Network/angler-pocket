import type { Holding } from '@angler-pocket/shared'

import { formatAmount, formatUsdWhole } from '../../../lib/format/format'

/**
 * "You hold 1.86M GRASS · $602,710"; without the value while the token has no price. `kind` is `cash` for a dollar
 * stablecoin, which keeps its cents.
 */
export function holdingLine(
  { amount, symbol, valueUsd }: Pick<Holding, 'amount' | 'symbol' | 'valueUsd'>,
  kind: 'token' | 'cash' = 'token',
): string {
  const held = `You hold ${formatAmount(amount, kind)} ${symbol}`
  return valueUsd === null ? held : `${held} · ${formatUsdWhole(valueUsd)}`
}
