export type TokenInfo = {
  symbol: string
  /** Null for a native coin that has no mint. */
  mint: string | null
  /** From token data (for example Coingecko categories), never from a list in this repository. */
  stablecoin: boolean
}

export interface TokenDirectory {
  bySymbol(symbol: string): Promise<TokenInfo | null>
  byMint(mint: string): Promise<TokenInfo | null>
}

/** Implementations must cache: one feed asks for many publication times of the same token. */
export interface PriceHistory {
  priceAt(token: TokenInfo, at: Date): Promise<number | null>
  priceNow(token: TokenInfo): Promise<number | null>
}

export type Market = { prices: PriceHistory; tokens: TokenDirectory }
