import { formatUsdCompact } from '../../../lib/format/format'

/** A null reserve is unknown (the backend has no reading); a zero reserve is a token with no pool. */
export function formatLiquidity(liquidityUsd: number | null): string {
  if (liquidityUsd === null) return 'Unknown'
  return liquidityUsd === 0 ? 'No pool' : formatUsdCompact(liquidityUsd)
}
