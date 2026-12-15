import type { BoardEntry, Holding } from '@angler-pocket/shared'

import { formatStockSymbol } from '../../../lib/market/stock-symbol'

/** What the board knows of a stock that names its token. */
type StockOfBoard = Pick<BoardEntry, 'ticker'> & { token: Pick<BoardEntry['token'], 'mint' | 'symbol' | 'name'> }

export type TokenIdentity = {
  /** Null when no data names the token: the screen shows its mint instead. */
  symbol: string | null
  name: string | null
}

/**
 * The symbol and name of a token screen. A tokenized stock on the board is written as the stock screen writes it ("NVDAx",
 * not the "NVDAX" of the portfolio); any other token takes the holding the wallet has of it. A link to a token that neither
 * knows has neither.
 */
export function tokenIdentity(
  mint: string,
  holding: Pick<Holding, 'symbol' | 'name'> | undefined,
  stocks: readonly StockOfBoard[],
): TokenIdentity {
  const stock = stocks.find((entry) => entry.token.mint === mint)
  if (stock !== undefined) {
    return { symbol: formatStockSymbol(stock.token.symbol, stock.ticker), name: stock.token.name }
  }
  return { symbol: holding?.symbol ?? null, name: holding?.name ?? null }
}
