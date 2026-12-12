import { sentenceCaseHeadline } from '@angler-pocket/shared'

import { namesCompany, type Company } from './names-company'

const WIRE_MARK = '*'
// "*NASDAQ - " in front of a wire line: the label of the source, in capitals, one to three words.
const WIRE_SOURCE_PREFIX = /^[A-Z0-9&.]+(?: [A-Z0-9&.]+){0,2}\s[-–—]\s+/
// "$META | " in front of a post.
const LEADING_CASHTAG = /^\$[A-Za-z.]+\s*[|:-]\s+/
// "#ANT • #CRWV ...", " $META", " (@Channel)" at the end of a post, with the ellipsis of a cut line.
const TRAILING_TAGS = /(?:[\s|•·,]+[#$]\p{L}[\p{L}\p{N}._]*)+\s*$/u
const TRAILING_HANDLE = /\s*\(@\w+\)\s*$/
const TRAILING_ELLIPSIS = /\s*[-–—]?\s*(?:\.{3,}|…)\s*$/

function withoutTrailingNoise(line: string): string {
  return line
    .replace(TRAILING_ELLIPSIS, '')
    .replace(TRAILING_HANDLE, '')
    .replace(TRAILING_TAGS, '')
    .replace(TRAILING_ELLIPSIS, '')
}

/**
 * A wire line can hold several items, each led by "*": the part that names the company is its headline, else the first one.
 */
function wireHeadline(line: string, company: Company | undefined): string {
  const parts = line
    .slice(WIRE_MARK.length)
    .split(/\s+\*\s*/)
    .map((part) => part.trim().replace(WIRE_SOURCE_PREFIX, ''))
    .filter((part) => part !== '')
  return (company === undefined ? undefined : parts.find((part) => namesCompany(part, company))) ?? parts[0] ?? line
}

type HeadlineSubject = {
  /** The company that the story is filed under: picks the item of a wire line and keeps its name in capitals. */
  company?: Company
  /** The summary of the story, in normal case: the words of a headline in capitals take their casing from it. */
  summary?: string | null | undefined
  /** The names of the other companies that the story is tagged with, spelled as they are. */
  otherNames?: readonly string[]
}

/**
 * The headline as a reader wants it: no wire marks, no source label, no trailing hashtags or ellipsis, and no capitals
 * only or lower case only.
 */
export function cleanHeadline(title: string, { company, summary, otherNames = [] }: HeadlineSubject = {}): string {
  const line = withoutTrailingNoise(title.replace(/\s+/g, ' ').trim()).replace(LEADING_CASHTAG, '')
  const headline = withoutTrailingNoise(line.startsWith(WIRE_MARK) ? wireHeadline(line, company) : line)
  if (headline === '') return title.trim()
  return sentenceCaseHeadline(headline, {
    prose: summary ? [summary] : [],
    names: company ? [company.ticker, company.name, ...otherNames] : [...otherNames],
  })
}
