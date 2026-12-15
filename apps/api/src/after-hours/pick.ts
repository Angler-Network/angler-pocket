import { learnWordCasing } from '@angler-pocket/shared'

import type { Config } from '../core/config'
import { headlineAbout } from '../news/story/story-about'
import type { TickerMapRow } from '../ticker-map/build'
import type { AfterHoursDeps } from './deps'
import type { EquityEntity, EquityNewsItem } from './equity-news'

/** Angler names the company that the news is about `primary`; a company that is only mentioned or the source is not it. */
const ABOUT_ROLE = 'primary'

export type CompanyPick = {
  item: EquityNewsItem
  entity: EquityEntity
  /** The headline of the item, cleaned for this company. */
  title: string
  tokens: readonly TickerMapRow[]
}

/**
 * The company that a news item is about, when it is a US listing that has a token on Solana. Of several such companies
 * the one that Angler is surest of wins; a company that Angler is less sure of than `minEntityConfidence` does not count.
 * An item tagged with more equities than `maxEquityTags` is a market roundup, about none of them. Items with no such
 * company, and the count of those that name a non-US company or a US company with no token, are left out and counted.
 * A company that Angler tags as the subject but that the headline and the first sentence of the summary do not name is a
 * passing mention.
 */
export async function pickCompanies(
  deps: Pick<AfterHoursDeps, 'isUsListed' | 'tokens'>,
  news: readonly EquityNewsItem[],
  limits: Pick<Config['news'], 'minEntityConfidence' | 'maxEquityTags'>,
): Promise<{ picks: CompanyPick[]; notUs: number; noToken: number; roundups: number; passing: number }> {
  const usByTicker = new Map<string, Promise<boolean>>()
  const isUs = (ticker: string) => {
    const known = usByTicker.get(ticker)
    if (known) return known
    const asked = deps.isUsListed(ticker)
    usByTicker.set(ticker, asked)
    return asked
  }

  // The acronyms and names that the stories of the feed spell give a headline in capitals its casing back.
  const learned = learnWordCasing({
    headlines: news.map((item) => item.title),
    names: news.flatMap((item) => item.entities.flatMap((entity) => [entity.name, entity.canonical_id])),
    prose: news.map((item) => item.summary_short ?? ''),
  })
  const picks: CompanyPick[] = []
  let notUs = 0
  let noToken = 0
  let roundups = 0
  let passing = 0
  for (const item of news) {
    if (item.entities.length > limits.maxEquityTags) {
      roundups += 1
      continue
    }
    const tagged = item.entities.filter(
      (entity) => entity.role === ABOUT_ROLE && entity.confidence >= limits.minEntityConfidence,
    )
    const entities = tagged
      .flatMap((entity) => {
        const title = headlineAbout(item, { ticker: entity.canonical_id, name: entity.name }, learned)
        return title === null ? [] : [{ entity, title }]
      })
      .sort((a, b) => b.entity.confidence - a.entity.confidence)
    if (tagged.length > 0 && entities.length === 0) passing += 1
    let found: CompanyPick | undefined
    let named = false
    let listed = false
    for (const { entity, title } of entities) {
      if (!(await isUs(entity.canonical_id))) {
        named = true
        continue
      }
      listed = true
      const tokens = await deps.tokens(entity.canonical_id)
      if (tokens.length > 0) {
        found = { item, entity, title, tokens }
        break
      }
    }
    if (found) picks.push(found)
    else if (listed) noToken += 1
    else if (named) notUs += 1
  }
  return { picks, notUs, noToken, roundups, passing }
}
