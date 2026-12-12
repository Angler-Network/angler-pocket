import type { MultiplierSource } from '@angler-pocket/shared'

export type RawBalance = { mint: string; amount: number }

export type TokenSnapshot = {
  mint: string
  symbol: string | null
  name: string | null
  logoUrl: string | null
  /** Per UI token: the onchain price divided by `multiplier`. */
  priceUsd: number | null
  /** The onchain price per raw unit. */
  rawPriceUsd: number | null
  /** The UI amount multiplier in force when the snapshot was read; 1 without a scaled UI amount. */
  multiplier: number
  multiplierSource: MultiplierSource
  change24hPct: number | null
  /** The reserve of the token over all its pools. */
  reserveUsd: number | null
  topPoolAddress: string | null
  /** The reserve of `topPoolAddress` alone: the pool that the price and the moves come from. */
  topPoolReserveUsd: number | null
  /** The 24 hour volume of the token over all its pools; absent in a recording that is older than this field. */
  volume24hUsd?: number | null | undefined
}

// A mint is absent when pricing it failed, and null when Coingecko does not know it.
export type SnapshotMap = ReadonlyMap<string, TokenSnapshot | null>

export type PortfolioRules = { minValueUsd: number; minLiquidityUsd: number }
