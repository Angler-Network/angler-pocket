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
 * Why the price of a tokenized stock cannot be trusted, or null. A null snapshot is a token that Coingecko has no pool
 * data for. `referenceUsd` is undefined when Coingecko has no price for the mint: the depth of the pool decides alone then.
 * The pool price compared is `priceUsd`, per share, after the multiplier.
 */
export function unreliableReason(
  snapshot: TokenSnapshot | null,
  referenceUsd: number | undefined,
  { liquidityFloorUsd, maxReferenceGapPct }: GuardSettings,
): UnreliableReason | null {
  const liquidityUsd = snapshot?.topPoolReserveUsd ?? null
  if (liquidityUsd === null || liquidityUsd < liquidityFloorUsd) return 'thin_pool'
  const priceUsd = snapshot?.priceUsd ?? null
  if (priceUsd === null || referenceUsd === undefined) return null
  return (Math.abs(priceUsd - referenceUsd) / referenceUsd) * PERCENT > maxReferenceGapPct ? 'price_gap' : null
}

export type Assessment = {
  /** The reason for each stock that has no reliable price; a reliable stock is not in the map. */
  unreliable: Map<string, UnreliableReason>
  /** The stocks whose snapshot the read did not answer: nothing is known about them, so they are not judged. */
  unreadable: Set<string>
  /** The reference prices could not be read: the gap rule was not applied, only the depth of the pools. */
  referenceFailed: boolean
}

/**
 * The tokenized stocks whose price must not be shown or traded: the feed, the alerts, the widget and the swap route
 * leave them out. Each one is logged with the prices that decided it. A read that fails is not a verdict: the caller
 * sees it in `unreadable` and `referenceFailed` and decides (the feed is short-lived, the swap is refused to retry).
 */
export function createStockGuard(reads: GuardReads, settings: GuardSettings) {
  return {
    async assess(mints: readonly string[]): Promise<Assessment> {
      const unique = [...new Set(mints)]
      const snapshots = unique.length === 0 ? new Map<string, TokenSnapshot | null>() : await reads.snapshots(unique)
      const unreadable = new Set(unique.filter((mint) => !snapshots.has(mint)))
      // The reference is read for the stocks that pass the depth rule only: the rest are out whatever it says.
      const deep = unique.filter(
        (mint) => snapshots.has(mint) && unreliableReason(snapshots.get(mint) ?? null, undefined, settings) === null,
      )
      let references = new Map<string, number>()
      let referenceFailed = false
      if (deep.length > 0) {
        try {
          references = await reads.referencePrices(deep)
        } catch (error) {
          referenceFailed = true
          console.warn(`stock guard: no reference prices: ${error instanceof Error ? error.message : 'unknown error'}`)
        }
      }
      const unreliable = new Map<string, UnreliableReason>()
      for (const mint of unique) {
        if (unreadable.has(mint)) continue
        const snapshot = snapshots.get(mint) ?? null
        const reason = unreliableReason(snapshot, references.get(mint), settings)
        if (reason === null) continue
        unreliable.set(mint, reason)
        console.warn(
          `stock guard: ${mint} (${snapshot?.symbol ?? 'unknown'}) has no reliable price (${reason}): pool price ` +
            `${snapshot?.priceUsd ?? 'none'}, reference ${references.get(mint) ?? 'none'}, top pool ${snapshot?.topPoolReserveUsd ?? 'unknown'} USD`,
        )
      }
      return { unreliable, unreadable, referenceFailed }
    },
  }
}

export type StockGuard = ReturnType<typeof createStockGuard>

/** The guard of the live backend: the snapshots and the reference prices of Coingecko, with the limits of the config. */
export function createLiveStockGuard(config: Config, { market, referencePrices }: CoingeckoData): StockGuard {
  return createStockGuard({ snapshots: (mints) => market.snapshots(mints), referencePrices }, config.afterHours)
}
