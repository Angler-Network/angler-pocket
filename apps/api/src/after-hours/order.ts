import type { AfterHoursItem } from '@angler-pocket/shared'

type Orderable = Pick<
  AfterHoursItem,
  'publishedAt' | 'moveSinceLastClosePct' | 'moveSinceClosePct' | 'moveSincePublishPct' | 'thinLiquidity'
>

/** A pool with no known reserve is thin: there is nothing to trade against that anybody can see. */
export function isThin(liquidityUsd: number | null, floorUsd: number): boolean {
  return liquidityUsd === null || liquidityUsd < floorUsd
}

// Deep pool with a move first, a deep pool without a move next, thin pools last.
function tier({ moveSinceLastClosePct, moveSinceClosePct, moveSincePublishPct, thinLiquidity }: Orderable): number {
  if (thinLiquidity) return 2
  return moveSinceLastClosePct !== null || moveSinceClosePct !== null || moveSincePublishPct !== null ? 0 : 1
}

/**
 * The feed order: the tiers above, and the newest story first inside each tier. The app shows one card per ticker,
 * led by the first story of the ticker in this order, so the order also picks the lead story.
 */
export function orderFeed<T extends Orderable>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => tier(a) - tier(b) || b.publishedAt.localeCompare(a.publishedAt))
}
