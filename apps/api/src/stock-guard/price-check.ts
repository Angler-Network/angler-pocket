import type { StockMints } from '../swap/stock-mints'
import type { StockGuard } from './guard'

/**
 * Whether the price of a mint may be shown with a move next to it: a token that is not a tokenized stock always may; a
 * stock only with a reliable price. A price that could not be checked (a failed read) is not shown either: a missing
 * reaction is safe, a wrong one is not.
 */
export type PriceCheck = (mint: string) => Promise<boolean>

export function createPriceCheck(stocks: StockMints, guard: StockGuard): PriceCheck {
  return async (mint) => {
    if (!(await stocks.has(mint))) return true
    const { referenceFailed, unreadable, unreliable } = await guard.assess([mint])
    return !unreliable.has(mint) && !unreadable.has(mint) && !referenceFailed
  }
}
