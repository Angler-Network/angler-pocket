import { formatAmount, formatUsd } from '../../../lib/format'

export type SkrBalance = { amount: number; valueUsd: number | null }

export type SeekerCardState = {
  checking: boolean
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

const CHECKING = 'checking...'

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
export function seekerLines({ checking, domain, isSeekerVerified, skr }: SeekerCardState): SeekerLine[] {
  const hasName = typeof domain === 'string' && domain !== ''
  const hasSkr = skr.amount > 0

  return [
    {
      id: 'name',
      text: checking ? `.skr name: ${CHECKING}` : `.skr name: ${hasName ? domain : 'none on this wallet'}`,
      hint: HINTS.name,
      found: !checking && hasName,
    },
    {
      id: 'genesis',
      text: `Seeker Genesis Token: ${checking ? CHECKING : isSeekerVerified ? 'Seeker verified' : 'not found'}`,
      hint: HINTS.genesis,
      found: !checking && isSeekerVerified === true,
    },
    {
      id: 'skr',
      text: skrText(skr),
      hint: HINTS.skr,
      found: hasSkr,
    },
  ]
}
