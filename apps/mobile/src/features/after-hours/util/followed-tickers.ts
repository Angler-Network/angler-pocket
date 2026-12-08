import { z } from 'zod'

export const followedTickersSchema = z.array(z.string())

/** The ticker added when it is missing and removed when it is there. */
export function toggleTicker(tickers: readonly string[], ticker: string): string[] {
  return tickers.includes(ticker) ? tickers.filter((followed) => followed !== ticker) : [...tickers, ticker]
}
