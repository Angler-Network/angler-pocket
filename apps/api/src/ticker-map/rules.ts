/** Coingecko category that lists the tokenized stocks of every issuer. */
export const ALL_ISSUERS_CATEGORY = 'tokenized-stock'

/**
 * Coingecko categories of single issuers. They list coins that `tokenized-stock` misses, and name the issuer in the
 * map row. A coin that is in none of them takes `ALL_ISSUERS_CATEGORY` as its issuer.
 */
export const ISSUER_CATEGORIES = ['xstocks-ecosystem', 'ondo-tokenized-assets', 'remora-markets-tokenized-rstocks']

type IssuerRule = {
  /** The shape that the Coingecko name of a token of this issuer has. */
  name: RegExp
  /** What the issuer adds to the ticker in the Coingecko symbol; the Coingecko symbol is lower case. */
  symbolSuffix: string
}

/** One rule per issuer structure that was read from the Coingecko data. A token that fits none of them is ambiguous. */
const ISSUER_RULES: readonly IssuerRule[] = [
  { name: /^.+ xStocks?$/, symbolSuffix: 'x' },
  { name: /^.+ \(Ondo Tokenized(?: Stock| ETF)?\)$/, symbolSuffix: 'on' },
  { name: /^.+ rStock$/, symbolSuffix: 'r' },
  { name: /^.+ \(Backpack Securities\)$/, symbolSuffix: '' },
  { name: /^.+ \(Securitize Tokenized Stock\)$/, symbolSuffix: '' },
]

/** A US ticker, with the share class after a dot as Coingecko and Angler write it (`BF.B`). */
const TICKER_SHAPE = /^[A-Z0-9]{1,6}(?:\.[A-Z])?$/

/**
 * The key that a ticker is matched by. Sources write a share class with a dot (`BF.B`), a hyphen (`BF-B`) or no
 * separator (`BFB`), so the key has none of them.
 */
export function tickerKey(ticker: string): string {
  return ticker.toUpperCase().replace(/[.-]/g, '')
}

export type AmbiguityReason =
  'no-issuer-rule' | 'symbol-without-suffix' | 'ticker-shape' | 'invalid-mint' | 'duplicate-mint'

export type Derivation = { ok: true; ticker: string } | { ok: false; reason: AmbiguityReason }

/** The ticker of the stock behind a token, from the structure of its Coingecko name and symbol. */
export function deriveTicker(coin: { name: string; symbol: string }): Derivation {
  const rule = ISSUER_RULES.find((candidate) => candidate.name.test(coin.name))
  if (!rule) return { ok: false, reason: 'no-issuer-rule' }
  const symbol = coin.symbol.toLowerCase()
  if (!symbol.endsWith(rule.symbolSuffix) || symbol.length === rule.symbolSuffix.length) {
    return { ok: false, reason: 'symbol-without-suffix' }
  }
  const ticker = symbol.slice(0, symbol.length - rule.symbolSuffix.length).toUpperCase()
  return TICKER_SHAPE.test(ticker) ? { ok: true, ticker } : { ok: false, reason: 'ticker-shape' }
}
