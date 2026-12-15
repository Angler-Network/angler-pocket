import type { StockVersion } from '@angler-pocket/shared'

/**
 * The version to buy: the one with the lowest price among those with a reliable price whose top pool holds at least
 * `minLiquidityUsd`. Null when
 * the stock has fewer than two priced versions with enough liquidity (nothing to compare) or the cheapest is tied.
 */
export function cheapestWithLiquidity(versions: readonly StockVersion[], minLiquidityUsd: number): string | null {
  const candidates = versions.filter(
    ({ token, unreliable }) =>
      unreliable === null && token.priceUsd !== null && (token.liquidityUsd ?? 0) >= minLiquidityUsd,
  )
  if (candidates.length < 2) return null
  const [cheapest, next] = [...candidates].sort((a, b) => (a.token.priceUsd ?? 0) - (b.token.priceUsd ?? 0))
  return cheapest !== undefined && next !== undefined && cheapest.token.priceUsd !== next.token.priceUsd
    ? cheapest.token.mint
    : null
}
