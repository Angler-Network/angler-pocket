import type { WordCasing } from '@angler-pocket/shared'

import { cleanHeadline, leadingCashtag } from './headline'
import { namesCompany, type Company } from './names-company'

// "Dr. Lee" and "U.S. Commerce" do not end a sentence: an initial, a dotted initialism or a title in front of the full stop.
const NOT_AN_END = /(?:^|[\s(])(?:\p{Lu}|(?:\p{L}\.)+\p{L}|mr|mrs|ms|dr|sen|rep|gov|gen|st|no|jr|sr|co|corp|inc|ltd)$/iu
const SENTENCE_END = /[.!?]["')\]]*\s+(?=[\p{Lu}"'(])/gu

function firstSentence(text: string): string {
  for (const end of text.matchAll(SENTENCE_END)) {
    const before = text.slice(0, end.index)
    if (!NOT_AN_END.test(before)) return text.slice(0, end.index + 1)
  }
  return text
}

type StoryText = {
  title: string
  summary_short?: string | null | undefined
  /** Every company that the story is tagged with. */
  entities?: readonly { name: string; canonical_id: string }[]
}

/**
 * Angler can tag a company as the subject of a story that only mentions it. The story is about the company when its
 * headline, the `$TICKER` that leads the post, or the first sentence of its summary names it. Returns the cleaned
 * headline, or null for a passing mention.
 */
export function headlineAbout(
  { title, summary_short: summary, entities = [] }: StoryText,
  company: Company,
  learned?: WordCasing,
): string | null {
  const headline = cleanHeadline(title, {
    company,
    summary,
    names: entities.flatMap((entity) => [entity.name, entity.canonical_id]),
    ...(learned ? { learned } : {}),
  })
  const cashtag = leadingCashtag(title)
  const named = `${cashtag === null ? '' : `$${cashtag} `}${headline}. ${firstSentence(summary ?? '')}`
  return namesCompany(named, company) ? headline : null
}
