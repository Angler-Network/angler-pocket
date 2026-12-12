import type { AfterHoursItem } from '@angler-pocket/shared'

const MIN_LETTERS = 8
const CAPITALS_SHARE = 0.8

const letterCount = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0

/**
 * Casing of the words that a headline in capitals would lose: the words of `reference` (the summary of the same story, which
 * is written in normal case) that carry an upper-case letter inside the word or all of it. A word that is capitalised only
 * because it starts a sentence says nothing about its casing and is left out.
 */
function wordCasing(reference: string): Map<string, string> {
  const casing = new Map<string, string>()
  for (const sentence of reference.split(/(?<=[.!?])\s+/)) {
    sentence
      .split(/\s+/)
      .map((raw) => raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
      .forEach((word, index) => {
        const capitals = letterCount(word, /\p{Lu}/gu)
        if (capitals === 0 || (index === 0 && capitals === 1)) return
        casing.set(word.toLowerCase(), word)
      })
  }
  return casing
}

/**
 * A wire headline written in capitals ("HOUSE NDAA TO BLOCK NVIDIA SALES") in sentence case. Names and acronyms keep the
 * casing they have in `reference`; a headline that is not mostly capitals is returned as it is.
 */
export function sentenceCaseHeadline(title: string, reference: readonly string[] = []): string {
  const letters = letterCount(title, /\p{L}/gu)
  if (letters < MIN_LETTERS || letterCount(title, /\p{Lu}/gu) / letters < CAPITALS_SHARE) return title

  const casing = wordCasing(reference.join('. '))
  const words = title
    .toLowerCase()
    .split(/(\s+)/)
    .map((part) => {
      const core = part.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
      const kept = casing.get(core)
      return kept === undefined ? part : part.replace(core, kept)
    })
  const text = words.join('')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** The headline of a story as the app shows it: a wire headline in capitals is put in sentence case. */
export function storyHeadline(item: Pick<AfterHoursItem, 'title' | 'summary' | 'ticker' | 'company'>): string {
  return sentenceCaseHeadline(item.title, [item.summary ?? '', item.ticker, item.company])
}
