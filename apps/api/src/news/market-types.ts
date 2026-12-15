import type { Company } from './story/names-company'

export type TokenInfo = {
  mint: string
  /** Null for a token that Coingecko knows by mint but gives no symbol: it has no news. */
  symbol: string | null
  /** From token data (for example Coingecko categories), never from a list in this repository. */
  stablecoin: boolean
  /** The company of a tokenized stock, from the ticker map. A story of such a token must name it. */
  company?: Company
}

interface TokenDirectory {
  /** Null when the mint is unknown. */
  byMint(mint: string): Promise<TokenInfo | null>
}

/** The prices of one token over the recent past, read once and used for every news item of that token. */
export type PriceSeries = {
  priceAt(at: Date): number | null
  priceNow: number | null
}

interface PriceHistory {
  series(token: TokenInfo): Promise<PriceSeries | null>
}

export type Market = { prices: PriceHistory; tokens: TokenDirectory }
