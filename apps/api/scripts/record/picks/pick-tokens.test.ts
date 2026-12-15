import { describe, expect, it } from 'vitest'

import { WSOL_MINT } from '../../../src/solana/constants'
import type { MarketCoin, Platforms } from '../reads/coingecko'
import { homeMint, pickCandidates } from './pick-tokens'

const coin = (id: string, symbol: string, marketCap: number | null): MarketCoin => ({
  id,
  symbol,
  name: id,
  market_cap: marketCap,
})

describe('homeMint', () => {
  it('takes the Solana mint of a coin that lists Solana first', () => {
    expect(homeMint('jupiter', { solana: 'jupMint', unichain: '0x1' })).toBe('jupMint')
  })

  it('skips a bridged copy, whose home chain is listed first', () => {
    expect(homeMint('aave', { ethereum: '0x1', solana: 'aaveMint' })).toBeNull()
  })

  it('maps the native coin to the wrapped mint and skips an unknown native coin', () => {
    expect(homeMint('solana', {})).toBe(WSOL_MINT)
    expect(homeMint('bitcoin', {})).toBeNull()
    expect(homeMint('missing', undefined)).toBeNull()
  })
})

describe('pickCandidates', () => {
  const ecosystem = [
    coin('jupiter', 'jup', 300),
    coin('usd-coin', 'usdc', 9000),
    coin('solana', 'sol', 5000),
    coin('fake-sol', 'sol', 10),
    coin('odd', 'a-b', 400),
    coin('bridged', 'brg', 800),
    coin('unlisted', 'zzz', null),
  ]
  const platforms = new Map<string, Platforms>([
    ['jupiter', { solana: 'jupMint' }],
    ['usd-coin', { ethereum: '0x1', solana: 'usdcMint' }],
    ['solana', {}],
    ['fake-sol', { solana: 'fakeMint' }],
    ['odd', { solana: 'oddMint' }],
    ['bridged', { ethereum: '0x2', solana: 'brgMint' }],
    ['unlisted', { solana: 'zzzMint' }],
  ])

  it('orders by market cap and leaves out excluded ids, bridged copies, odd symbols and repeated symbols', () => {
    const picked = pickCandidates(ecosystem, new Set(['usd-coin']), platforms, 10)
    expect(picked.map((c) => c.coin.id)).toEqual(['solana', 'jupiter', 'unlisted'])
    expect(picked[0]?.mint).toBe(WSOL_MINT)
  })

  it('keeps only the top candidates', () => {
    expect(pickCandidates(ecosystem, new Set(), platforms, 1).map((c) => c.coin.id)).toEqual(['solana'])
  })
})
