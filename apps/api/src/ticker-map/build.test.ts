import { describe, expect, it } from 'vitest'

import { address } from '../../test-support/helpers'
import { buildTickerMap, findTokens, type TokenizedCoin } from './build'
import { samples } from '../../test-support/samples/ticker-map'

const builtAt = new Date('2026-12-08T12:00:00Z')

function build(coins: readonly TokenizedCoin[], mints: ReadonlyMap<string, string>) {
  return buildTickerMap(coins, mints, builtAt)
}

const recorded = {
  coins: samples.map(({ id, symbol, name, image }) => ({ id, symbol, name, image })),
  mints: new Map(samples.flatMap((coin) => (coin.solanaMint ? [[coin.id, coin.solanaMint] as const] : []))),
}

describe('buildTickerMap on recorded Coingecko coins', () => {
  const map = build(recorded.coins, recorded.mints)

  it('counts every coin once: mapped, ambiguous or without a Solana mint', () => {
    expect(map.stats).toMatchObject({ coins: 13, mappedCleanly: 9, ambiguous: 3, noSolanaMint: 1 })
    expect(map.stats.mappedCleanly + map.stats.ambiguous + map.stats.noSolanaMint).toBe(map.stats.coins)
  })

  it('lists the coins that it cannot map, with the reason', () => {
    expect(map.ambiguous.map((coin) => [coin.symbol, coin.reason])).toEqual([
      ['secz', 'no-issuer-rule'],
      ['curr', 'no-issuer-rule'],
      ['blkgrwon', 'no-issuer-rule'],
    ])
  })

  it('keeps several tokens for one ticker, with the issuer of each', () => {
    const issuers = findTokens(map, 'NVDA').map((row) => row.issuer)
    expect(issuers.sort()).toEqual([
      'backpack-securities',
      'ondo-tokenized-assets',
      'remora-markets-tokenized-rstocks',
      'securitize',
      'xstocks-ecosystem',
    ])
    expect(map.stats).toMatchObject({ tickers: 5, tickersWithSeveralTokens: 1 })
  })

  it('finds a share class however the source writes it', () => {
    const mints = ['BRK.B', 'BRK-B', 'BRKB', 'brk.b'].map((ticker) => findTokens(map, ticker)[0]?.mint)
    expect(new Set(mints).size).toBe(1)
    expect(mints[0]).toBe(recorded.mints.get('berkshire-hathaway-xstock'))
  })

  it('finds nothing for a ticker without a token', () => {
    expect(findTokens(map, 'LLOY.L')).toEqual([])
  })
})

describe('buildTickerMap on tokens that look alike', () => {
  const coin = (id: string, symbol: string, name: string): TokenizedCoin => ({ id, symbol, name, image: null })
  const nvidia = coin('nvidia-xstock', 'nvdax', 'NVIDIA xStock')
  const sameMint = coin('nvidia-xstock-copy', 'nvdax', 'NVIDIA xStock')
  const otherCompany = coin('strategy-xstock', 'strcx', 'Strategy xStock')
  const mint = address(1)

  it('keeps one token for one mint, the same one whatever the order of the coins', () => {
    const mints = new Map([
      [nvidia.id, mint],
      [sameMint.id, mint],
    ])
    for (const coins of [
      [nvidia, sameMint],
      [sameMint, nvidia],
    ]) {
      const map = build(coins, mints)
      expect(findTokens(map, 'NVDA').map((row) => row.name)).toEqual(['NVIDIA xStock'])
      expect(map.stats).toMatchObject({ mappedCleanly: 2, ambiguous: 0 })
    }
  })

  it('trusts neither coin when one mint has two different tickers', () => {
    const map = build(
      [nvidia, otherCompany],
      new Map([
        [nvidia.id, mint],
        [otherCompany.id, mint],
      ]),
    )
    expect(map.stats).toMatchObject({ mappedCleanly: 0, ambiguous: 2, tickers: 0 })
    expect(map.ambiguous.map((entry) => entry.reason)).toEqual(['duplicate-mint', 'duplicate-mint'])
  })

  it('does not map a mint that is not a Solana address', () => {
    const map = build([nvidia], new Map([[nvidia.id, '0xnot-a-solana-address']]))
    expect(map.stats).toMatchObject({ mappedCleanly: 0, ambiguous: 1 })
    expect(map.ambiguous[0]?.reason).toBe('invalid-mint')
  })

  it('has the hazard of a key without separators: BP.L finds the token of BPL', () => {
    const bpl = coin('bpl-xstock', 'bplx', 'BPL xStock')
    const map = build([bpl], new Map([[bpl.id, mint]]))
    expect(findTokens(map, 'BP.L').map((row) => row.ticker)).toEqual(['BPL'])
  })
})
