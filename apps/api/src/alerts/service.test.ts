import { describe, expect, it } from 'vitest'

import type { AnglerNewsItem } from '../news/angler-schema'
import type { Market, TokenInfo } from '../news/market'
import type { NewsSource } from '../news/source'
import { address } from '../testing'
import { createAlertsService } from './service'

const SOL: TokenInfo = { mint: address(1), symbol: 'SOL', stablecoin: false }
const USDC: TokenInfo = { mint: address(2), symbol: 'USDC', stablecoin: true }

const item = (id: number, coins: string[], publishedAt: string): AnglerNewsItem => ({
  id,
  title: `item ${id}`,
  importance_score: 50,
  coins,
  published_at: publishedAt,
})

const items = [
  item(1, ['SOL'], '2026-12-08T11:00:00.000Z'),
  item(2, ['USDC'], '2026-12-08T11:30:00.000Z'),
  item(3, ['SOL', 'USDC'], '2026-12-08T09:00:00.000Z'),
]

const news = {
  source: {
    latest: (symbol, limit) => Promise.resolve(items.filter((i) => i.coins?.includes(symbol)).slice(0, limit)),
  } satisfies NewsSource,
  market: {
    prices: { series: () => Promise.resolve({ priceAt: () => 100, priceNow: 110 }) },
    tokens: { byMint: (mint) => Promise.resolve([SOL, USDC].find((token) => token.mint === mint) ?? null) },
  } satisfies Market,
}

const SINCE = new Date('2026-12-08T10:00:00.000Z')

describe('alerts service', () => {
  it('alerts on news about a held token, with the move since publication', async () => {
    const service = createAlertsService({
      news,
      heldTokens: () => Promise.resolve([{ mint: SOL.mint, symbol: 'SOL' }]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 0,
    })
    const alerts = await service.alertsFor(address(9), SINCE)
    expect(alerts).toMatchObject([{ id: '1', mint: SOL.mint, symbol: 'SOL', changePct: 10 }])
  })

  it('never alerts on a stablecoin, held or not', async () => {
    const service = createAlertsService({
      news,
      heldTokens: () => Promise.resolve([{ mint: USDC.mint, symbol: 'USDC' }]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 0,
    })
    expect(await service.alertsFor(address(9), SINCE)).toEqual([])
  })

  it('leaves out news below the minimum importance', async () => {
    const service = createAlertsService({
      news,
      heldTokens: () => Promise.resolve([{ mint: SOL.mint, symbol: 'SOL' }]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 51,
    })
    expect(await service.alertsFor(address(9), SINCE)).toEqual([])
  })

  it('gives the news of a symbol to the most valuable token that has it', async () => {
    const spam = { mint: address(3), symbol: 'SOL' }
    const service = createAlertsService({
      news,
      heldTokens: () => Promise.resolve([{ mint: SOL.mint, symbol: 'SOL' }, spam]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 0,
    })
    expect((await service.alertsFor(address(9), SINCE)).map((alert) => alert.mint)).toEqual([SOL.mint])
  })

  it('counts a mint once and answers nothing for a wallet without tokens', async () => {
    const twice = createAlertsService({
      news,
      heldTokens: () =>
        Promise.resolve([
          { mint: SOL.mint, symbol: 'SOL' },
          { mint: SOL.mint, symbol: 'SOL' },
        ]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 0,
    })
    expect(await twice.alertsFor(address(9), SINCE)).toHaveLength(1)

    const empty = createAlertsService({
      news,
      heldTokens: () => Promise.resolve([]),
      maxTokens: 10,
      maxMints: 5,
      minImportance: 0,
    })
    expect(await empty.alertsFor(address(9), SINCE)).toEqual([])
  })
})
