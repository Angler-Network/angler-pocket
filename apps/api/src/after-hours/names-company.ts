import type { EquityEntity, EquityNewsItem } from './equity-news'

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
  const firstWord = short.split(/\s+/)[0] ?? ''
  return [short, ...(firstWord.length >= MIN_NAME_WORD_LENGTH ? [firstWord] : [])].filter((text) => text !== '')
}

/**
 * Angler can tag a company as the subject of a story that only mentions it. The story is about the company when its
 * headline or summary names it: the ticker in capitals, or the name without its legal suffix ("Tesla" for "Tesla, Inc.").
 */
export function namesCompany(item: Pick<EquityNewsItem, 'title' | 'summary_short'>, entity: EquityEntity): boolean {
  const text = `${item.title}. ${item.summary_short ?? ''}`
  const ticker = entity.canonical_id
  if (ticker.length >= MIN_TICKER_LENGTH && new RegExp(`(?<![\\w.])${escape(ticker)}(?![\\w])`).test(text)) return true
  return companyNames(entity.name).some((name) => new RegExp(`(?<!\\w)${escape(name)}(?!\\w)`, 'i').test(text))
}
