import { sentenceCaseHeadline, type WordCasing } from '@angler-pocket/shared'

import { namesCompany, type Company } from './names-company'

const WIRE_MARK = '*'
// "*NASDAQ - " in front of a wire line: the label of the source, one to three words, all in capitals or all in lower case.
const WIRE_SOURCE_PREFIX = /^[\p{L}\p{N}&.]+(?: [\p{L}\p{N}&.]+){0,2}\s[-–—]\s+/u
// "$META | " in front of a post.
const LEADING_CASHTAG = /^\$(\p{L}[\p{L}.]*)\s*[|:-]\s+/u
// What a post carries at its end and a headline does not: a link, a spaced ellipsis ("MONTHS ..."), the handle of the channel
// ("(@Channel)") and a run of tags ("#ANT • #CRWV", "$META").
const TRAILING_NOISE = [
  /\s+https?:\/\/\S+\s*$/,
  /\s+(?:[-–—]\s*)?(?:\.{3,}|…)\s*$/,
  /\s*\(@\w+\)\s*$/,
  /(?:[\s|•·,]+[#$]\p{L}[\p{L}\p{N}._]*)+\s*$/u,
]
// A line that Angler cut in the middle of a word ends in "…" with no space before it, and keeps it.
const CUT_LINE = /(?<=\S)\.{3,}$/

function withoutTrailingNoise(line: string): string {
  let text = line.trim()
  for (let stripped = strip(text); stripped !== text; stripped = strip(text)) text = stripped
  return text.replace(CUT_LINE, '…')
}

const strip = (text: string) => TRAILING_NOISE.reduce((rest, noise) => rest.replace(noise, ''), text).trim()

/** The ticker of a `$TICKER | ` that leads a post, which can be all that names the company. */
export function leadingCashtag(title: string): string | null {
  return LEADING_CASHTAG.exec(title.trim())?.[1] ?? null
}

function withoutWireSource(part: string): string {
  const label = WIRE_SOURCE_PREFIX.exec(part)?.[0]
  if (label === undefined) return part
  const name = label.replace(/\s[-–—]\s+$/, '')
  return name === name.toUpperCase() || name === name.toLowerCase() ? part.slice(label.length) : part
}

/** A wire line can hold several items, each led by "*": the part that names the company is its headline, else the first one. */
function wireHeadline(line: string, company: Company | undefined): string {
  const parts = line
    .slice(WIRE_MARK.length)
    .split(/\s+\*\s*/)
    .map((part) => withoutWireSource(part.trim()))
    .filter((part) => part !== '')
  return (company === undefined ? undefined : parts.find((part) => namesCompany(part, company))) ?? parts[0] ?? line
}

type HeadlineSubject = {
  /** The company that the story is filed under: picks the item of a wire line. */
  company?: Company
  /** The summary of the story, in normal case: the words of a headline in capitals take their casing from it. */
  summary?: string | null | undefined
  /** The names and tickers of the companies that the story is tagged with, spelled as they are. */
  names?: readonly string[]
  /** What the other stories of the feed say about casing. */
  learned?: WordCasing
}

/**
 * The headline as a reader wants it: no wire mark, source label, link, trailing hashtags or ellipsis, and no capitals
 * only or lower case only.
 */
export function cleanHeadline(title: string, { company, learned, names = [], summary }: HeadlineSubject = {}): string {
  const line = withoutTrailingNoise(title.replace(/\s+/g, ' ')).replace(LEADING_CASHTAG, '')
  const headline = withoutTrailingNoise(line.startsWith(WIRE_MARK) ? wireHeadline(line, company) : line)
  if (headline === '') return title.trim()
  return sentenceCaseHeadline(headline, {
    ...(learned ? { learned } : {}),
    prose: summary ? [summary] : [],
    names: company ? [company.ticker, company.name, ...names] : names,
  })
}
