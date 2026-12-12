import { describe, expect, it } from 'vitest'

import { chooseSampleWallet, heldNewsTokens, type Candidate } from './sample-wallet'

const news = [
  { mint: 'a', symbol: 'AAA', priceUsd: 10 },
  { mint: 'b', symbol: 'BBB', priceUsd: 1 },
  { mint: 'c', symbol: 'CCC', priceUsd: null },
]

describe('heldNewsTokens', () => {
  it('counts the news tokens above the dust value and adds up their value', () => {
    const balances = [
      { mint: 'a', amount: 2 },
      { mint: 'b', amount: 0.5 },
      { mint: 'c', amount: 9 },
      { mint: 'x', amount: 100 },
    ]
    expect(heldNewsTokens(balances, news, 1)).toEqual({ tokens: ['AAA'], valueUsd: 20 })
  })
})

describe('chooseSampleWallet', () => {
  const candidate = (
    wallet: string,
    tokens: string[],
    valueUsd: number,
    stocks: string[] = ['NVDAx'],
    holdsSkr = false,
  ): Candidate => ({ wallet, stocks, tokens, valueUsd, holdsSkr })
  const limits = { maxValueUsd: 250_000, minNewsTokens: 2 }

  it('takes the wallet with the most news tokens and breaks a tie with the smaller total', () => {
    const best = chooseSampleWallet(
      [candidate('rich', ['A', 'B'], 9000), candidate('few', ['A'], 1), candidate('plain', ['A', 'B'], 300)],
      limits,
    )
    expect(best.wallet).toBe('plain')
  })

  it('takes a wallet that holds a tokenized stock over one that holds more news tokens', () => {
    const best = chooseSampleWallet(
      [candidate('crypto', ['A', 'B', 'C'], 100, []), candidate('stocks', ['A', 'B'], 5000, ['NVDAx'])],
      limits,
    )
    expect(best.wallet).toBe('stocks')
  })

  // The sample wallet of v0.2.0 was worth $3.2M and held no stock: the Portfolio never showed its stock section.
  it('takes a believable wallet with a stock and SKR over a whale with more stocks', () => {
    const best = chooseSampleWallet(
      [
        candidate('whale', ['A', 'B'], 3_200_000, ['NVDAx', 'TSLAx', 'AAPLx']),
        candidate('plain', ['A', 'B'], 4_000, ['NVDAx']),
        candidate('seeker', ['A', 'B'], 6_000, ['NVDAx'], true),
      ],
      limits,
    )
    expect(best.wallet).toBe('seeker')
  })

  it('fails when no wallet holds a stock, or enough news tokens', () => {
    expect(() => chooseSampleWallet([candidate('none', ['A', 'B'], 1, [])], limits)).toThrow(/tokenized stock/)
    expect(() => chooseSampleWallet([candidate('few', ['A'], 1)], limits)).toThrow(/pass a wallet/)
    expect(() => chooseSampleWallet([], limits)).toThrow(/pass a wallet/)
  })
})
