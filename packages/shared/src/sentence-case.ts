const MIN_LETTERS = 8
const CAPITALS_SHARE = 0.8
// A longer word in capitals inside a text in normal case is shouted, not an acronym ("UKMTO" is one, "ANCORA" is not).
const MAX_ACRONYM_LENGTH = 5

// "WSJ", "CNBC", "TSMC": a short word in capitals with no vowel is an acronym, not a plain word.
const VOWELLESS_ACRONYM = /^[^AEIOUY\p{Ll}\P{L}]{2,4}$/u
// "U.S", "J.P": initials with dots. "FY27", "J&J", "10-K", "5G": a digit or an ampersand makes a code, not a word.
const DOTTED_INITIALS = /\p{L}\.\p{L}/u
const CODE = /[\p{N}&]/u

const letterCount = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0
const trimmed = (word: string) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
const capitalsOf = (word: string) => letterCount(word, /\p{Lu}/gu)

/** The casing of words by their lower-case form. */
export type WordCasing = ReadonlyMap<string, string>

export type CaseEvidence = {
  /** What a feed taught (`learnWordCasing`), the weakest evidence. */
  learned?: WordCasing
  /** Sentences of the same story, in normal case. A word that is capitalised only because it starts a sentence says nothing. */
  prose?: readonly string[]
  /** Names and tickers, spelled as they are: every word keeps its casing. */
  names?: readonly string[]
}

const shouts = (text: string) => {
  const letters = letterCount(text, /\p{L}/gu)
  return letters >= MIN_LETTERS && capitalsOf(text) / letters >= CAPITALS_SHARE
}

/**
 * The words of `texts` that carry a capital: all of them, or only those with two or more capitals ("CEO", "CoreWeave")
 * when `acronymsOnly`. A word that starts a sentence with its one capital says nothing about its casing.
 */
function capitalisedWords(texts: readonly string[], acronymsOnly: boolean): Map<string, string> {
  const casing = new Map<string, string>()
  for (const sentence of texts.join('. ').split(/(?<=[.!?])\s+/)) {
    sentence
      .split(/\s+/)
      .map(trimmed)
      .forEach((word, index) => {
        const capitals = capitalsOf(word)
        if (capitals === 0 || (acronymsOnly && capitals < 2) || (index === 0 && capitals === 1)) return
        if (capitals > 1 && word === word.toUpperCase() && word.length > MAX_ACRONYM_LENGTH) return
        casing.set(word.toLowerCase(), word)
      })
  }
  return casing
}

/**
 * What the stories of one feed say about casing, so that a headline in capitals gets its acronyms back from the others:
 * the capitalised words of the summaries, the acronyms of the headlines in normal case, and the names and tickers as
 * given. A text in capitals teaches nothing. A word with one capital that also appears in lower case is a plain word.
 */
export function learnWordCasing({
  headlines = [],
  names = [],
  prose = [],
}: {
  headlines?: readonly string[]
  names?: readonly string[]
  prose?: readonly string[]
}): WordCasing {
  const quietProse = prose.filter((text) => !shouts(text))
  const quietHeadlines = headlines.filter((text) => !shouts(text))
  const plainWords = new Set(
    [...quietProse, ...quietHeadlines]
      .flatMap((text) => text.split(/\s+/).map(trimmed))
      .filter((word) => word !== '' && capitalsOf(word) === 0),
  )
  const learned = new Map([...capitalisedWords(quietProse, false), ...capitalisedWords(quietHeadlines, true)])
  for (const [key, word] of learned) if (capitalsOf(word) === 1 && plainWords.has(key)) learned.delete(key)
  return new Map([...learned, ...namesCasing(names)])
}

function namesCasing(names: readonly string[]): Map<string, string> {
  const casing = new Map<string, string>()
  for (const name of names)
    for (const word of name.split(/\s+/).map(trimmed)) if (word !== '') casing.set(word.toLowerCase(), word)
  return casing
}

/**
 * A headline written in one case, in capitals ("HOUSE NDAA TO BLOCK NVIDIA SALES") or with no capital at all, in sentence
 * case. Words keep the casing that the evidence gives them. Without evidence, dotted initials, codes with a digit or `&`
 * and short words in capitals with no vowel stay as they are; every other word goes to lower case. A headline in normal
 * case is returned as it is.
 */
export function sentenceCaseHeadline(title: string, { learned, names, prose }: CaseEvidence = {}): string {
  const letters = letterCount(title, /\p{L}/gu)
  if (letters < MIN_LETTERS) return title
  const capitalsShare = capitalsOf(title) / letters
  if (capitalsShare > 0 && capitalsShare < CAPITALS_SHARE) return title

  const casing = new Map([...(learned ?? []), ...capitalisedWords(prose ?? [], false), ...namesCasing(names ?? [])])
  const text = title
    .split(/(\s+)/)
    .map((part) => {
      const core = trimmed(part)
      const key = core.toLowerCase()
      const kept = casing.get(key)
      if (kept !== undefined) return part.toLowerCase().replace(key, kept)
      if (VOWELLESS_ACRONYM.test(core) || DOTTED_INITIALS.test(core) || (capitalsOf(core) > 0 && CODE.test(core)))
        return part
      return part.toLowerCase()
    })
    .join('')
  return text.charAt(0).toUpperCase() + text.slice(1)
}
