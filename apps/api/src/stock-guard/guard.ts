import type { UnreliableReason } from '@angler-pocket/shared'

import type { CoingeckoData } from '../coingecko'
import type { ReferencePrices } from '../coingecko/reference-prices'
import type { Config } from '../config'
import type { SnapshotMap, TokenSnapshot } from '../portfolio/types'

const PERCENT = 100

export type GuardSettings = {
  /** A top pool with less reserve than this (USD), or with none known, gives no reliable price. */
  liquidityFloorUsd: number
  /** A pool price more than this percent from the reference price is not reliable. */
  maxReferenceGapPct: number
}

type GuardReads = {
  snapshots(mints: readonly string[]): Promise<SnapshotMap>
  referencePrices: ReferencePrices
}

/**
 * Why the price of a tokenized stock cannot be trusted, or null. `referenceUsd` is undefined when the reference price is
 * unknown: the depth of the pool decides alone then. The pool price here is per share, after the multiplier.
 */
export function unreliableReason(
  snapshot: TokenSnapshot | null | undefined,
  referenceUsd: number | undefined,
  { liquidityFloorUsd, maxReferenceGapPct }: GuardSettings,
): UnreliableReason | null {
  const liquidityUsd = snapshot?.topPoolReserveUsd ?? null
  if (liquidityUsd === null || liquidityUsd < liquidityFloorUsd) return 'thin_pool'
  const priceUsd = snapshot?.priceUsd ?? null
  if (priceUsd === null || referenceUsd === undefined) return null
  return (Math.abs(priceUsd - referenceUsd) / referenceUsd) * PERCENT > maxReferenceGapPct ? 'price_gap' : null
}

/**
 * The tokenized stocks whose price must not be shown or traded: the feed, the alerts, the widget and the swap route
 * leave them out. Each one is logged with the prices that decided it.
 */
export function createStockGuard(reads: GuardReads, settings: GuardSettings) {
  return {
    /** The reason for each of `mints` that has no reliable price; a reliable mint is not in the map. */
    async assess(mints: readonly string[]): Promise<Map<string, UnreliableReason>> {
      const unique = [...new Set(mints)]
      const snapshots = unique.length === 0 ? new Map<string, TokenSnapshot | null>() : await reads.snapshots(unique)
      // The reference is read for the stocks that pass the depth rule only: the rest are out whatever it says.
      const deep = unique.filter((mint) => unreliableReason(snapshots.get(mint), undefined, settings) === null)
      const references = deep.length === 0 ? new Map<string, number>() : await reads.referencePrices(deep)
      const unreliable = new Map<string, UnreliableReason>()
      for (const mint of unique) {
        const snapshot = snapshots.get(mint)
        const reason = unreliableReason(snapshot, references.get(mint), settings)
        if (reason === null) continue
        unreliable.set(mint, reason)
        console.warn(
          `stock guard: ${mint} (${snapshot?.symbol ?? 'unknown'}) has no reliable price (${reason}): pool price ` +
            `${snapshot?.priceUsd ?? 'none'}, reference ${references.get(mint) ?? 'none'}, top pool ${snapshot?.topPoolReserveUsd ?? 'unknown'} USD`,
        )
      }
      return unreliable
    },
  }
}

export type StockGuard = ReturnType<typeof createStockGuard>

/** The guard of the live backend: the snapshots and the reference prices of Coingecko, with the limits of the config. */
export function createLiveStockGuard(config: Config, { market, referencePrices }: CoingeckoData): StockGuard {
  return createStockGuard({ snapshots: (mints) => market.snapshots(mints), referencePrices }, config.afterHours)
}
