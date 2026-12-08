import type { TokenizedStock } from '@angler-pocket/shared'

import type { SnapshotMap, TokenSnapshot } from '../portfolio/types'
import type { TickerMapRow } from './build'

/** The token of a ticker with the deepest pool; with no known pool depth, the first one. */
export function mostLiquid(tokens: readonly TickerMapRow[], snapshots: SnapshotMap): TickerMapRow | undefined {
  const depth = (token: TickerMapRow) => snapshots.get(token.mint)?.reserveUsd ?? -1
  return [...tokens].sort((a, b) => depth(b) - depth(a))[0]
}

export function tokenOf(row: TickerMapRow, snapshot: TokenSnapshot | null | undefined): TokenizedStock {
  const priceUsd = snapshot?.priceUsd ?? null
  const liquidityUsd = snapshot?.reserveUsd ?? null
  return {
    mint: row.mint,
    symbol: row.symbol,
    name: row.name,
    issuer: row.issuer,
    logoUrl: row.logoUrl,
    priceUsd: priceUsd !== null && priceUsd > 0 ? priceUsd : null,
    liquidityUsd: liquidityUsd !== null && liquidityUsd >= 0 ? liquidityUsd : null,
  }
}
