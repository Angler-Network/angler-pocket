import { cleanHeadline } from './headline'
import { namesCompany, type Company } from './names-company'

// A full stop, then a capital: "Inc. said" does not end a sentence in the text, but it never hides the name before it.
const SENTENCE_END = /[.!?]["')\]]*\s+(?=[\p{Lu}"'(])/u

function firstSentence(text: string): string {
  const end = SENTENCE_END.exec(text)
  return end === null ? text : text.slice(0, end.index + 1)
}

/**
 * Angler can tag a company as the subject of a story that only mentions it. The story is about the company when its
 * headline, or the first sentence of its summary, names it. Returns the cleaned headline, or null for a passing mention.
 */
export function headlineAbout(
  {
    title,
    summary_short: summary,
    entities = [],
  }: { title: string; summary_short?: string | null | undefined; entities?: readonly { name: string }[] },
  company: Company,
): string | null {
  const headline = cleanHeadline(title, { company, summary, otherNames: entities.map((entity) => entity.name) })
  return namesCompany(`${headline}. ${firstSentence(summary ?? '')}`, company) ? headline : null
}
