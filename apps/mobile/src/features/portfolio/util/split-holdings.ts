import type { Holding } from '@angler-pocket/shared'

/** What the After Hours feed knows of a tokenized stock, by its mint. */
export type StockMove = { movePct: number | null; lastCloseAt: string }

export type HeldStock = { holding: Holding; move: StockMove }

/** The holdings that are tokenized stocks, with their move since the last close, and the rest of the wallet. */
export function splitHoldings(
  holdings: readonly Holding[],
  stocks: ReadonlyMap<string, StockMove>,
): { stocks: HeldStock[]; crypto: Holding[] } {
  const held: HeldStock[] = []
  const crypto: Holding[] = []
  for (const holding of holdings) {
    const move = stocks.get(holding.mint)
    if (move === undefined) crypto.push(holding)
    else held.push({ holding, move })
  }
  return { stocks: held, crypto }
}
