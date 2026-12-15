import { formatAmount, formatUsd } from '../../lib/format/format'

type SkrBalance = { amount: number; valueUsd: number | null }

/** `unknown` is a read that failed: the card says it could not check, never that the wallet has none. */
type ReadState = 'checking' | 'unknown' | 'ready'

export type SeekerCardState = {
  /** The .skr name and the Genesis Token. */
  identity: ReadState
  /** The SKR balance, from the portfolio. */
  balance: ReadState
  /** The primary .skr name; null or undefined when the wallet has none. */
  domain: string | null | undefined
  isSeekerVerified: boolean | undefined
  skr: SkrBalance
}

type SeekerLine = {
  id: 'name' | 'genesis' | 'skr'
  text: string
  /** One short line on what the feature does in the app. */
  hint: string
}

/**
 * What the card shows. A wallet without Seeker items is the normal case, so `empty` is one quiet row that says what the
 * app does on a Seeker; the lines of a wallet that has items are only the items it has, never a list of what is missing.
 */
export type SeekerView =
  { kind: 'items'; lines: SeekerLine[] } | { kind: 'empty' } | { kind: 'checking' } | { kind: 'unreadable' }

const HINTS = {
  name: 'Your name replaces the address across the app.',
  genesis: 'Adds a Seeker verified badge to your wallet.',
  skr: 'Never hidden as dust in your portfolio.',
} as const

function skrText({ amount, valueUsd }: SkrBalance): string {
  return valueUsd === null ? `SKR ${formatAmount(amount)}` : `SKR ${formatAmount(amount)} · ${formatUsd(valueUsd)}`
}

function heldLines({ balance, domain, identity, isSeekerVerified, skr }: SeekerCardState): SeekerLine[] {
  const lines: SeekerLine[] = []
  if (identity === 'ready' && typeof domain === 'string' && domain !== '') {
    lines.push({ id: 'name', text: `.skr name: ${domain}`, hint: HINTS.name })
  }
  if (identity === 'ready' && isSeekerVerified === true) {
    lines.push({ id: 'genesis', text: 'Seeker verified', hint: HINTS.genesis })
  }
  if (balance === 'ready' && skr.amount > 0) lines.push({ id: 'skr', text: skrText(skr), hint: HINTS.skr })
  return lines
}

export function seekerView(state: SeekerCardState): SeekerView {
  const lines = heldLines(state)
  if (lines.length > 0) return { kind: 'items', lines }
  if (state.identity === 'checking' || state.balance === 'checking') return { kind: 'checking' }
  if (state.identity === 'unknown' || state.balance === 'unknown') return { kind: 'unreadable' }
  return { kind: 'empty' }
}
