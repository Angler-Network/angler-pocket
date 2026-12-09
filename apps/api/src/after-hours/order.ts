import type { AfterHoursItem } from '@angler-pocket/shared'

type Orderable = Pick<AfterHoursItem, 'publishedAt' | 'thinLiquidity'>

/** A pool with no known reserve is thin: there is nothing to trade against that anybody can see. */
export function isThin(liquidityUsd: number | null, floorUsd: number): boolean {
  return liquidityUsd === null || liquidityUsd < floorUsd
}

/**
 * The feed order: deep pools first, thin ones last, and the newest story first inside each group. Every item has a move
 * (the service leaves out the ones without). The app shows one card per ticker, led by the first story of the ticker in
 * this order, so the order also picks the lead story.
 */
export function orderFeed<T extends Orderable>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) => Number(a.thinLiquidity) - Number(b.thinLiquidity) || b.publishedAt.localeCompare(a.publishedAt),
  )
}
