export type Company = { ticker: string; name: string }

// What follows a company's name in a legal name but not in a headline: "Tesla, Inc." is "Tesla" in the news.
const LEGAL_SUFFIX =
  /[\s,]+(?:inc|incorporated|corp|corporation|co|company|ltd|limited|plc|llc|nv|sa|ag|holdings?|group|class\s+[a-c])\.?$/i
const MIN_TICKER_LENGTH = 2
const MIN_NAME_WORD_LENGTH = 4

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function companyNames(name: string): string[] {
  let short = name.trim()
  for (let stripped = short.replace(LEGAL_SUFFIX, ''); stripped !== short; stripped = short.replace(LEGAL_SUFFIX, ''))
    short = stripped
  const firstWord = short.split(/[\s.]+/)[0] ?? ''
  return [short, ...(firstWord.length >= MIN_NAME_WORD_LENGTH ? [firstWord] : [])].filter((text) => text !== '')
}

/** The text names the company: its ticker in capitals, or its name without the legal suffix ("Tesla" for "Tesla, Inc."). */
export function namesCompany(text: string, { ticker, name }: Company): boolean {
  if (ticker.length >= MIN_TICKER_LENGTH && new RegExp(`(?<![\\w.])${escape(ticker)}(?![\\w])`).test(text)) return true
  return companyNames(name).some((candidate) => new RegExp(`(?<!\\w)${escape(candidate)}(?!\\w)`, 'i').test(text))
}
