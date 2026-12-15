import type { StockHit } from '@angler-pocket/shared'

import { searchStocks } from '../ticker-map/search'
import { tickerKey } from '../ticker-map/rules'
import type { BoardService } from './board/board'
import type { AfterHoursDeps } from './deps'

/** The tickers on the board; empty when the board cannot be built, so a search still answers from the ticker map. */
async function boardTickers(board: BoardService): Promise<Set<string>> {
  try {
    return new Set((await board.board()).items.map((entry) => tickerKey(entry.ticker)))
  } catch (error) {
    console.warn(`stock search: the board is not available, onBoard is false for every hit (${String(error)})`)
    return new Set()
  }
}

/** A search over every tokenized stock of the ticker map. A stock that is not on the board can still be found and followed. */
export function createStockSearch(deps: Pick<AfterHoursDeps, 'mappedTokens'>, board: BoardService, limit: number) {
  return {
    async search(query: string): Promise<StockHit[]> {
      const found = searchStocks(await deps.mappedTokens(), query, limit)
      if (found.length === 0) return []
      const onBoard = await boardTickers(board)
      return found.map((stock) => ({ ...stock, onBoard: onBoard.has(tickerKey(stock.ticker)) }))
    },
  }
}

export type StockSearch = ReturnType<typeof createStockSearch>
