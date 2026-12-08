import { describe, expect, it } from 'vitest'

import { address } from '../testing'
import { buildTickerMap, findTokens, type TokenizedCoin } from './build'
import { samples } from './samples'

const builtAt = new Date('2026-12-08T12:00:00Z')

function build(coins: readonly TokenizedCoin[], mints: ReadonlyMap<string, string>) {
  return buildTickerMap(coins, mints, builtAt)
}

const recorded = {
  coins: samples.map(({ id, symbol, name, image, categories }) => ({ id, symbol, name, image, categories })),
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

  it('keeps several tokens for one ticker, with the issuer category of each', () => {
    const issuers = Object.fromEntries(findTokens(map, 'NVDA').map((row) => [row.symbol, row.issuer]))
    expect(issuers).toEqual({
      nvdax: 'xstocks-ecosystem',
      nvdar: 'remora-markets-tokenized-rstocks',
      nvda: 'tokenized-stock',
    })
    expect(map.stats).toMatchObject({ tickers: 7, tickersWithSeveralTokens: 1 })
  })

  it('finds a share class however the source writes it', () => {
    const mints = ['BRK.B', 'BRK-B', 'BRKB', 'brk.b'].map((ticker) => findTokens(map, ticker)[0]?.mint)
    expect(new Set(mints).size).toBe(1)
    expect(mints[0]).toBe(recorded.mints.get('berkshire-hathaway-xstock'))
  })

  it('finds nothing for a ticker without a token', () => {
    expect(findTokens(map, 'LLOY.L')).toEqual([])
  })

  it('maps a token to the Solana mint of Coingecko', () => {
    const row = findTokens(map, 'CRCL')[0]
    expect(row).toMatchObject({
      issuer: 'ondo-tokenized-assets',
    })
    expect(row?.mint).toBe(recorded.mints.get('circle-internet-group-ondo-tokenized-stock'))
  })
})

describe('buildTickerMap on bad mints', () => {
  const nvidia = recorded.coins[0]
  const strategy = recorded.coins[2]
  if (!nvidia || !strategy) throw new Error('samples changed')

  it('keeps one token per mint', () => {
    const mint = address(1)
    const map = build(
      [nvidia, strategy],
      new Map([
        [nvidia.id, mint],
        [strategy.id, mint],
      ]),
    )
    expect(map.stats).toMatchObject({ mappedCleanly: 1, ambiguous: 1 })
    expect(map.ambiguous[0]?.reason).toBe('duplicate-mint')
  })

  it('does not map a mint that is not a Solana address', () => {
    const map = build([nvidia], new Map([[nvidia.id, '0xnot-a-solana-address']]))
    expect(map.stats).toMatchObject({ mappedCleanly: 0, ambiguous: 1 })
    expect(map.ambiguous[0]?.reason).toBe('invalid-mint')
  })
})
