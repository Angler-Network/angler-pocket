import type { Holding } from '@angler-pocket/shared'

export type PricingStatus =
  { kind: 'empty' } | { kind: 'none' } | { kind: 'partial'; unpriced: number } | { kind: 'full' }

/** How much of a wallet the total value covers: a holding without a price adds nothing to it. */
export function getPricingStatus(holdings: readonly Pick<Holding, 'valueUsd'>[]): PricingStatus {
  if (holdings.length === 0) return { kind: 'empty' }
  const unpriced = holdings.filter((holding) => holding.valueUsd === null).length
  if (unpriced === holdings.length) return { kind: 'none' }
  return unpriced === 0 ? { kind: 'full' } : { kind: 'partial', unpriced }
}
