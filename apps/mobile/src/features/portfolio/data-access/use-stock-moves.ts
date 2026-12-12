import { useMemo } from 'react'

import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { useBoard } from '@/features/markets/data-access/use-board'
import type { StockMove } from '@/features/portfolio/util/split-holdings'

/**
 * The tokenized stocks that the board and the After Hours feed price, by mint, each with its move since the last close.
 * The board covers every liquid stock, so a held stock with no story is still a stock; the feed covers a backend with no
 * board.
 */
export function useStockMoves(): ReadonlyMap<string, StockMove> {
  const board = useBoard().data
  const items = useAfterHours().data?.items
  return useMemo(() => {
    const moves = new Map<string, StockMove>()
    for (const entry of board?.items ?? []) {
      moves.set(entry.token.mint, {
        movePct: entry.moveSinceLastClosePct,
        lastCloseAt: board?.market.lastCloseAt ?? '',
      })
    }
    for (const item of items ?? []) {
      if (!moves.has(item.token.mint)) {
        moves.set(item.token.mint, { movePct: item.moveSinceLastClosePct, lastCloseAt: item.market.lastCloseAt })
      }
    }
    return moves
  }, [board, items])
}
