import { solanaAddressSchema, type StockHit } from '@angler-pocket/shared'

export type SharedOutcome =
  | { kind: 'token'; mint: string }
  | { kind: 'stock'; ticker: string }
  | { kind: 'choose'; hits: readonly StockHit[] }
  | { kind: 'search'; text: string }

export type StockLookup = (query: string) => Promise<readonly StockHit[]>

export type ShareLimits = {
  /** The most searches that one shared text may cost. */
  maxLookups: number
  /** The shortest word, in letters, that can name a company. */
  minNameLength: number
  /** The longest text that the search box takes. */
  maxSearchLength: number
}

const MINT_LENGTH = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
const CASHTAG = /\$([A-Za-z][A-Za-z0-9]{0,5}(?:[.-][A-Za-z])?)(?![A-Za-z0-9])/g
// A ticker written in capitals: NVDA, BRK.B.
const BARE_TICKER = /(?<![\p{L}\p{N}$.-])[A-Z][A-Z0-9]{1,5}(?:[.-][A-Z])?(?![\p{L}\p{N}])/gu
const WORD = /\p{L}[\p{L}'’]*/gu

const tickerKey = (ticker: string) => ticker.toUpperCase().replace(/[.-]/g, '')
const unique = <T>(values: readonly T[], keyOf: (value: T) => string = String) => [
  ...new Map(values.map((value) => [keyOf(value), value])).values(),
]

/** The first word of the text that is a Solana address. */
export function findMint(text: string): string | null {
  return (
    text.split(/[^A-Za-z0-9]+/).find((word) => MINT_LENGTH.test(word) && solanaAddressSchema.safeParse(word).success) ??
    null
  )
}

/** The tickers written with a dollar sign: `$NVDA`. */
export function cashtagsIn(text: string): string[] {
  return unique(
    [...text.matchAll(CASHTAG)].flatMap((match) => (match[1] === undefined ? [] : [match[1].toUpperCase()])),
    tickerKey,
  )
}

/** The words that look like a ticker: two to six capitals, with a share class after a dot or a hyphen. */
export function bareTickersIn(text: string): string[] {
  return unique(text.match(BARE_TICKER) ?? [], tickerKey)
}

/** The words that can name a company, the capitalised ones first: a company is written with a capital letter. */
export function nameWordsIn(text: string, minLength: number): string[] {
  const words = (text.match(WORD) ?? [])
    .map((word) => word.replace(/['’]s$/i, ''))
    .filter((word) => word.length >= minLength)
  const capitalised = words.filter((word) => word.charAt(0) !== word.charAt(0).toLowerCase())
  return unique([...capitalised, ...words], (word) => word.toLowerCase())
}

const firstWordOf = (company: string) => company.toLowerCase().split(/[\s.,&()-]+/)[0] ?? ''

type Tier = { queries: string[]; accepts: (hit: StockHit, query: string) => boolean }

/**
 * What the text is about, in the order of how sure each way is: a Solana address, a `$TICKER`, a ticker in capitals, the
 * first word of a company name. The first way that finds stocks decides; one stock opens its screen, several are offered
 * to choose from, none leaves the text for the search box. A ticker counts only when it is a ticker of the search, so
 * "CEO" is not a stock because it is in capitals.
 */
export async function resolveSharedText(
  text: string,
  lookup: StockLookup,
  limits: ShareLimits,
): Promise<SharedOutcome> {
  const mint = findMint(text)
  if (mint !== null) return { kind: 'token', mint }

  const sameTicker = (hit: StockHit, query: string) => tickerKey(hit.ticker) === tickerKey(query)
  const tiers: Tier[] = [
    { queries: cashtagsIn(text), accepts: sameTicker },
    { queries: bareTickersIn(text), accepts: sameTicker },
    {
      queries: nameWordsIn(text, limits.minNameLength),
      accepts: (hit, query) => firstWordOf(hit.company) === query.toLowerCase(),
    },
  ]

  let budget = limits.maxLookups
  for (const tier of tiers) {
    const queries = tier.queries.slice(0, budget)
    budget -= queries.length
    const found = await Promise.all(
      queries.map(async (query) => (await lookup(query)).filter((hit) => tier.accepts(hit, query))),
    )
    const hits = unique(found.flat(), (hit) => tickerKey(hit.ticker))
    const [only] = hits
    if (only !== undefined && hits.length === 1) return { kind: 'stock', ticker: only.ticker }
    if (hits.length > 1) return { kind: 'choose', hits }
  }
  return { kind: 'search', text: text.replace(/\s+/g, ' ').trim().slice(0, limits.maxSearchLength).trim() }
}
