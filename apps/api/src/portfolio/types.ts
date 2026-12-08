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
  reserveUsd: number | null
  topPoolAddress: string | null
}

// A mint is absent when pricing it failed, and null when Coingecko does not know it.
export type SnapshotMap = ReadonlyMap<string, TokenSnapshot | null>

export type PortfolioRules = { minValueUsd: number; minLiquidityUsd: number }
