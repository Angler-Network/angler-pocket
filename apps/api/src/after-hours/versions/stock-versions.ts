import type { StockVersion, StockVersions } from '@angler-pocket/shared'

import { type GuardSettings, poolGapPct, unreliableReason } from '../../stock-guard/guard'
import { tokenOf } from '../../ticker-map/choose'
import { issuerLabel } from '../../ticker-map/rules'
import type { AfterHoursDeps } from '../deps'

type VersionDeps = Pick<AfterHoursDeps, 'tokens' | 'snapshots' | 'referencePrices'>

/** The reference price of the stock, or null when it has none or the read failed: the versions are then listed with no gap. */
async function referenceOf(deps: VersionDeps, mints: readonly string[]): Promise<number | null> {
  try {
    return [...(await deps.referencePrices(mints)).values()][0] ?? null
  } catch (error) {
    console.warn(`stock versions: no reference price (${String(error)})`)
    return null
  }
}

/**
 * Every tokenized version of a ticker that the ticker map holds, with the pool price, the gap to the all-venue price, the
 * 24 hour volume and the liquidity of each, the deepest pool first, and the verdict of the stock guard on each pool price. It reads what the board and the stock guard already
 * read (the map, the snapshots, the reference price), so it asks Coingecko for nothing new. Null for a ticker that has no
 * token on Solana.
 */
export function createStockVersions(deps: VersionDeps, settings: GuardSettings) {
  return async (ticker: string): Promise<StockVersions | null> => {
    const rows = await deps.tokens(ticker)
    const [first] = rows
    if (first === undefined) return null
    const mints = rows.map((row) => row.mint)
    const [snapshots, referencePriceUsd] = await Promise.all([deps.snapshots(mints), referenceOf(deps, mints)])

    const versions = rows.map((row): StockVersion => {
      const snapshot = snapshots.get(row.mint)
      const token = tokenOf(row, snapshot)
      return {
        token,
        issuerName: issuerLabel(row.issuer),
        chain: 'solana',
        gapPct:
          token.priceUsd === null || referencePriceUsd === null ? null : poolGapPct(token.priceUsd, referencePriceUsd),
        volume24hUsd: snapshot?.volume24hUsd ?? null,
        unreliable: unreliableReason(snapshot ?? null, referencePriceUsd ?? undefined, settings),
      }
    })
    versions.sort(
      (a, b) =>
        (b.token.liquidityUsd ?? -1) - (a.token.liquidityUsd ?? -1) || a.token.symbol.localeCompare(b.token.symbol),
    )
    return { ticker: first.ticker, referencePriceUsd, versions }
  }
}
