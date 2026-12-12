import type { Holding } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { splitHoldings } from './split-holdings'

const holding = (mint: string): Holding => ({ mint, symbol: mint, name: mint, amount: 1, valueUsd: 1 }) as Holding

describe('splitHoldings', () => {
  it('puts the held tokenized stocks first with their move, and keeps the order of the rest', () => {
    const stocks = new Map([['NVDAx', { movePct: -3.07, lastCloseAt: '2026-12-04T21:00:00.000Z' }]])
    const split = splitHoldings([holding('SOL'), holding('NVDAx'), holding('JUP')], stocks)
    expect(split.stocks.map((entry) => [entry.holding.mint, entry.move.movePct])).toEqual([['NVDAx', -3.07]])
    expect(split.crypto.map((entry) => entry.mint)).toEqual(['SOL', 'JUP'])
  })

  it('has no stocks for a wallet that holds none, or when the feed knows none', () => {
    expect(splitHoldings([holding('SOL')], new Map()).stocks).toEqual([])
    expect(splitHoldings([], new Map([['NVDAx', { movePct: 1, lastCloseAt: 'x' }]]))).toEqual({
      stocks: [],
      crypto: [],
    })
  })
})
