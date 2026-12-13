import { useMemo } from 'react'

import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import type { ApiError } from '@/features/api/data-access/api-client'
import { useBoard } from '@/features/markets/data-access/use-board'
import type { StockMove } from '@/features/portfolio/util/split-holdings'

export type StockMoves = {
  /** The moves by mint. */
  moves: ReadonlyMap<string, StockMove>
  /** Set when neither the board nor the feed loaded: the app cannot tell which holdings are stocks. */
  failure: ApiError | null
  retry: () => void
}

/**
 * The tokenized stocks that the board and the After Hours feed price, by mint, each with its move since the last close.
 * The board covers every liquid stock, so a held stock with no story is still a stock; the feed covers a backend with no
 * board.
 */
export function useStockMoves(): StockMoves {
  const board = useBoard()
  const feed = useAfterHours()
  const boardData = board.data
  const items = feed.data?.items
  const moves = useMemo(() => {
    const byMint = new Map<string, StockMove>()
    for (const entry of boardData?.items ?? []) {
      byMint.set(entry.token.mint, {
        movePct: entry.moveSinceLastClosePct,
        lastCloseAt: boardData?.market.lastCloseAt ?? '',
      })
    }
    for (const item of items ?? []) {
      if (!byMint.has(item.token.mint)) {
        byMint.set(item.token.mint, { movePct: item.moveSinceLastClosePct, lastCloseAt: item.market.lastCloseAt })
      }
    }
    return byMint
  }, [boardData, items])

  const nothing = boardData === undefined && items === undefined
  const error = board.error ?? feed.error
  return {
    moves,
    failure: nothing && error !== null ? error.error : null,
    retry: () => {
      board.refetch()
      void feed.refetch()
    },
  }
}
