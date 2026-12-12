/** Coingecko category that lists the tokenized stocks of every issuer. */
const ALL_ISSUERS_CATEGORY = 'tokenized-stock'

type IssuerRule = {
  /** Names the issuer in the map row: its Coingecko category, or a name of ours when the issuer has none. */
  issuer: string
  /** The name that the issuer goes by, as the app shows it. */
  label: string
  /** The Coingecko category of the issuer. It lists coins that `ALL_ISSUERS_CATEGORY` misses. */
  category: string | null
  /** The shape that the Coingecko name of a token of this issuer has; the group `company` is the name of the company. */
  name: RegExp
  /** What the issuer adds to the ticker in the Coingecko symbol; the Coingecko symbol is lower case. */
  symbolSuffix: string
}

/** One rule per issuer structure that was read from the Coingecko data. A token that fits none of them is ambiguous. */
export const ISSUER_RULES: readonly IssuerRule[] = [
  {
    issuer: 'xstocks-ecosystem',
    label: 'xStocks',
    category: 'xstocks-ecosystem',
    name: /^(?<company>.+) xStocks?$/,
    symbolSuffix: 'x',
  },
  {
    issuer: 'ondo-tokenized-assets',
    label: 'Ondo',
    category: 'ondo-tokenized-assets',
    name: /^(?<company>.+) \(Ondo Tokenized(?: Stock| ETF)?\)$/,
    symbolSuffix: 'on',
  },
  {
    issuer: 'remora-markets-tokenized-rstocks',
    label: 'Remora',
    category: 'remora-markets-tokenized-rstocks',
    name: /^(?<company>.+) rStock$/,
    symbolSuffix: 'r',
  },
  {
    issuer: 'backpack-securities',
    label: 'Backpack',
    category: null,
    name: /^(?<company>.+) \(Backpack Securities\)$/,
    symbolSuffix: '',
  },
  {
    issuer: 'securitize',
    label: 'Securitize',
    category: null,
    name: /^(?<company>.+) \(Securitize Tokenized Stock\)$/,
    symbolSuffix: '',
  },
]

/** The categories that are read: all issuers, and each issuer that has a category of its own. */
export const TOKENIZED_STOCK_CATEGORIES: readonly string[] = [
  ALL_ISSUERS_CATEGORY,
  ...ISSUER_RULES.flatMap((rule) => (rule.category === null ? [] : [rule.category])),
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

export type Derivation = { ok: true; ticker: string; issuer: string } | { ok: false; reason: AmbiguityReason }

/** The ticker of the stock behind a token, from the structure of its Coingecko name and symbol. */
export function deriveTicker(coin: { name: string; symbol: string }): Derivation {
  const rule = ISSUER_RULES.find((candidate) => candidate.name.test(coin.name))
  if (!rule) return { ok: false, reason: 'no-issuer-rule' }
  const symbol = coin.symbol.toLowerCase()
  if (!symbol.endsWith(rule.symbolSuffix) || symbol.length === rule.symbolSuffix.length) {
    return { ok: false, reason: 'symbol-without-suffix' }
  }
  const ticker = symbol.slice(0, symbol.length - rule.symbolSuffix.length).toUpperCase()
  return TICKER_SHAPE.test(ticker) ? { ok: true, ticker, issuer: rule.issuer } : { ok: false, reason: 'ticker-shape' }
}

/** The company behind a token, from its Coingecko name (`NVIDIA xStock` is NVIDIA); a name of no known shape stays as it is. */
export function companyOf(tokenName: string): string {
  for (const { name } of ISSUER_RULES) {
    const company = name.exec(tokenName)?.groups?.company?.trim()
    if (company) return company
  }
  return tokenName
}

/** The name that an issuer goes by; the id of the issuer when the rules do not know it. */
export function issuerLabel(issuer: string): string {
  return ISSUER_RULES.find((rule) => rule.issuer === issuer)?.label ?? issuer
}
