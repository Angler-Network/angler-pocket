import { useMemo } from 'react'

import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import type { StockMove } from '@/features/portfolio/util/split-holdings'

/** The tokenized stocks that the After Hours feed prices, by mint, each with its move since the last close. */
export function useStockMoves(): ReadonlyMap<string, StockMove> {
  const items = useAfterHours().data?.items
  return useMemo(() => {
    const moves = new Map<string, StockMove>()
    for (const item of items ?? []) {
      if (!moves.has(item.token.mint)) {
        moves.set(item.token.mint, { movePct: item.moveSinceLastClosePct, lastCloseAt: item.market.lastCloseAt })
      }
    }
    return moves
  }, [items])
}
