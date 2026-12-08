export type TokenInfo = {
  mint: string
  /** Null for a token that Coingecko knows by mint but gives no symbol: it has no news. */
  symbol: string | null
  /** From token data (for example Coingecko categories), never from a list in this repository. */
  stablecoin: boolean
}

export interface TokenDirectory {
  /** Null when the mint is unknown. */
  byMint(mint: string): Promise<TokenInfo | null>
}

/** The prices of one token over the recent past, read once and used for every news item of that token. */
export type PriceSeries = {
  priceAt(at: Date): number | null
  priceNow: number | null
}

export interface PriceHistory {
  series(token: TokenInfo): Promise<PriceSeries | null>
}

export type Market = { prices: PriceHistory; tokens: TokenDirectory }
