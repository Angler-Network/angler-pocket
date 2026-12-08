import { describe, expect, it } from 'vitest'

import { pickTickerSamples } from './pick-ticker-samples'

const coin = (id: string, symbol: string, name: string) => ({ id, symbol, name, image: null })

describe('pickTickerSamples', () => {
  const coins = [
    coin('a-xstock', 'aax', 'A xStock'),
    coin('b-xstock', 'bbx', 'B xStock'),
    coin('c-ondo', 'ccon', 'C (Ondo Tokenized Stock)'),
    coin('b-ondo', 'bbon', 'B (Ondo Tokenized Stock)'),
    coin('brk-xstock', 'brk.bx', 'Berkshire xStock'),
    coin('portfolio', 'pfon', 'Ondo Portfolio'),
    coin('eth-only', 'ethx', 'E xStock'),
  ]
  const mints = new Map(coins.filter((c) => c.id !== 'eth-only').map((c) => [c.id, `mint-${c.id}`]))

  it('takes one coin per issuer structure, the share class, a coin that does not fit, one without a mint and the most shared ticker', () => {
    const ids = pickTickerSamples(coins, mints).map((sample) => sample.id)
    expect(ids).toEqual(['a-xstock', 'c-ondo', 'brk-xstock', 'portfolio', 'eth-only', 'b-xstock', 'b-ondo'])
  })

  it('records the Solana mint, and null when the coin has none', () => {
    const samples = pickTickerSamples(coins, mints)
    expect(samples.find((sample) => sample.id === 'a-xstock')?.solanaMint).toBe('mint-a-xstock')
    expect(samples.find((sample) => sample.id === 'eth-only')?.solanaMint).toBeNull()
  })
})
