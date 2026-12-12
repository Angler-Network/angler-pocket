import { formatAmount, formatUsd } from '../../../lib/format'

export type SkrBalance = { amount: number; valueUsd: number | null }

/** `unknown` is a read that failed: the card says it could not check, never that the wallet has none. */
export type ReadState = 'checking' | 'unknown' | 'ready'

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

export type SeekerLine = {
  id: 'name' | 'genesis' | 'skr'
  text: string
  /** One short line on what the feature does in the app. */
  hint: string
  found: boolean
}

const NOT_READY = { checking: 'checking...', unknown: 'could not check' } as const

const HINTS = {
  name: 'Your name replaces the address across the app.',
  genesis: 'Adds a Seeker verified badge to your wallet.',
  skr: 'Never hidden as dust in your portfolio.',
} as const

function skrText({ amount, valueUsd }: SkrBalance): string {
  const value = valueUsd === null ? '' : ` (${formatUsd(valueUsd)})`
  return `SKR: ${formatAmount(amount)}${value}`
}

/** A wallet without any of the three is a normal state, so every line has a plain "none" text. */
export function seekerLines({ balance, domain, identity, isSeekerVerified, skr }: SeekerCardState): SeekerLine[] {
  const hasName = typeof domain === 'string' && domain !== ''
  const hasSkr = skr.amount > 0
  const identityReady = identity === 'ready'

  return [
    {
      id: 'name',
      text: `.skr name: ${identityReady ? (hasName ? domain : 'none on this wallet') : NOT_READY[identity]}`,
      hint: HINTS.name,
      found: identityReady && hasName,
    },
    {
      id: 'genesis',
      text: `Seeker Genesis Token: ${identityReady ? (isSeekerVerified ? 'Seeker verified' : 'not found') : NOT_READY[identity]}`,
      hint: HINTS.genesis,
      found: identityReady && isSeekerVerified === true,
    },
    {
      id: 'skr',
      text: balance === 'ready' ? skrText(skr) : `SKR: ${NOT_READY[balance]}`,
      hint: HINTS.skr,
      found: balance === 'ready' && hasSkr,
    },
  ]
}
