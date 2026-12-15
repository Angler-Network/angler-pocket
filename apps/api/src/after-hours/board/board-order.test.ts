import { describe, expect, it } from 'vitest'

import { boardEntryOf, isDeepPool, rankBoard } from './board-order'

const DEEP = 250_000

function entry(ticker: string, move: number, liquidityUsd: number, gapNoted = false) {
  const token = { liquidityUsd }
  const allVenues = { priceUsd: 1, poolGapPct: gapNoted ? 2.9 : 0.1, gapNoted }
  return { ticker, moveSinceLastClosePct: move, token, allVenues, deepPool: isDeepPool({ token, allVenues }, DEEP) }
}

describe('rankBoard, the board of 12 December 2026', () => {
  // FWDI and CYPH led the list with $41K and $38K pools; FWDI also had a 2.9% gap to the other venues.
  const board = [
    entry('FWDI', 6.01, 41_000, true),
    entry('CYPH', 3.76, 38_500, true),
    entry('CRCL', 3.32, 900_000),
    entry('RKLB', 2.8, 63_000),
    entry('NVDA', -0.52, 2_350_000),
    entry('TSLA', 0.4, 1_900_000),
    entry('MSTR', 3.23, 1_100_000, true),
  ]

  it('lists the deep pools with no gap note first, each group by the size of the move', () => {
    expect(rankBoard(board).map((row) => row.ticker)).toEqual(['CRCL', 'NVDA', 'TSLA', 'FWDI', 'CYPH', 'MSTR', 'RKLB'])
  })

  it('puts a deep pool with a gap note in the second group', () => {
    expect(isDeepPool({ token: { liquidityUsd: 1_100_000 }, allVenues: board[6]?.allVenues ?? null }, DEEP)).toBe(false)
  })

  it('counts a pool with no all-venue price by its depth alone, and an unknown depth as shallow', () => {
    expect(isDeepPool({ token: { liquidityUsd: DEEP }, allVenues: null }, DEEP)).toBe(true)
    expect(isDeepPool({ token: { liquidityUsd: null }, allVenues: null }, DEEP)).toBe(false)
  })
})

describe('boardEntryOf', () => {
  const items = [{ ticker: 'BF.B' }, { ticker: 'NVDA' }] as Parameters<typeof boardEntryOf>[0]['items']

  it('finds a ticker in either spelling and says undefined for one that is not listed', () => {
    expect(boardEntryOf({ items }, 'BF-B')?.ticker).toBe('BF.B')
    expect(boardEntryOf({ items }, 'nvda')?.ticker).toBe('NVDA')
    expect(boardEntryOf({ items }, 'AAPL')).toBeUndefined()
  })
})
