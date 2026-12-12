const MIN_LETTERS = 8
const CAPITALS_SHARE = 0.8

// "WSJ", "CNBC", "TSMC": a short word in capitals with no vowel is an acronym, not a plain word.
const VOWELLESS_ACRONYM = /^[^AEIOUY\p{Ll}\P{L}]{2,4}$/u
const letterCount = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0
const trimmed = (word: string) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')

export type CaseEvidence = {
  /** Sentences of the same story, in normal case. A word that is capitalised only because it starts a sentence says nothing. */
  prose?: readonly string[]
  /** Names and tickers, spelled as they are: every word keeps its casing. */
  names?: readonly string[]
}

/** The casing of the words that a headline written in one case would lose, by the lower-case form of the word. */
function wordCasing({ prose = [], names = [] }: CaseEvidence): Map<string, string> {
  const casing = new Map<string, string>()
  for (const sentence of prose.join('. ').split(/(?<=[.!?])\s+/)) {
    sentence
      .split(/\s+/)
      .map(trimmed)
      .forEach((word, index) => {
        const capitals = letterCount(word, /\p{Lu}/gu)
        if (capitals === 0 || (index === 0 && capitals === 1)) return
        casing.set(word.toLowerCase(), word)
      })
  }
  for (const name of names) {
    for (const word of name.split(/\s+/).map(trimmed)) if (word !== '') casing.set(word.toLowerCase(), word)
  }
  return casing
}

/**
 * A headline written in one case, in capitals ("HOUSE NDAA TO BLOCK NVIDIA SALES") or with no capital at all, in sentence
 * case. Names and acronyms keep the casing they have in the evidence; a headline in normal case is returned as it is.
 */
export function sentenceCaseHeadline(title: string, evidence: CaseEvidence = {}): string {
  const letters = letterCount(title, /\p{L}/gu)
  if (letters < MIN_LETTERS) return title
  const capitalsShare = letterCount(title, /\p{Lu}/gu) / letters
  if (capitalsShare > 0 && capitalsShare < CAPITALS_SHARE) return title

  const casing = wordCasing(evidence)
  const text = title
    .split(/(\s+)/)
    .map((part) => {
      const core = trimmed(part)
      if (VOWELLESS_ACRONYM.test(core)) return part
      const lower = part.toLowerCase()
      const kept = casing.get(core.toLowerCase())
      return kept === undefined ? lower : lower.replace(core.toLowerCase(), kept)
    })
    .join('')
  return text.charAt(0).toUpperCase() + text.slice(1)
}
