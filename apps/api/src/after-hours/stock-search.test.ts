import { describe, expect, it, vi } from 'vitest'

import type { TickerMapRow } from '../ticker-map/build'
import type { BoardService } from './board/board'
import { createStockSearch } from './stock-search'

const row = (ticker: string, name: string): TickerMapRow => ({
  ticker,
  mint: `mint-${ticker}`,
  symbol: `${ticker}x`,
  name,
  issuer: 'xstocks-ecosystem',
  logoUrl: null,
})

const deps = {
  mappedTokens: () => Promise.resolve([row('NVDA', 'NVIDIA xStock'), row('JNJ', 'Johnson & Johnson xStock')]),
}

describe('the stock search', () => {
  it('marks the stocks that are on the board', async () => {
    const board = { board: () => Promise.resolve({ items: [{ ticker: 'NVDA' }] }) } as unknown as BoardService
    const hits = await createStockSearch(deps, board, 20).search('nv')
    expect(hits.map((hit) => [hit.ticker, hit.onBoard])).toEqual([['NVDA', true]])
    expect((await createStockSearch(deps, board, 20).search('jnj')).map((hit) => [hit.ticker, hit.onBoard])).toEqual([
      ['JNJ', false],
    ])
  })

  it('still answers when the board cannot be built', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const board = { board: () => Promise.reject(new Error('coingecko down')) } as unknown as BoardService
    const hits = await createStockSearch(deps, board, 20).search('nvda')
    expect(hits).toEqual([{ ticker: 'NVDA', company: 'NVIDIA', logoUrl: null, onBoard: false }])
    warn.mockRestore()
  })
})
