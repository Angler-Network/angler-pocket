export type RawBalance = { mint: string; amount: number }

export type TokenSnapshot = {
  mint: string
  symbol: string | null
  name: string | null
  logoUrl: string | null
  priceUsd: number | null
  change24hPct: number | null
  reserveUsd: number | null
  topPoolAddress: string | null
}

// A mint is absent when pricing it failed, and null when Coingecko does not know it.
export type SnapshotMap = ReadonlyMap<string, TokenSnapshot | null>

export type PortfolioRules = { minValueUsd: number; minLiquidityUsd: number }
