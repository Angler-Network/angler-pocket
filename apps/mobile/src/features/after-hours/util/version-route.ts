/** The quote to buy one tokenized version of a stock: the swap screen of the ticker, with the mint of the version. */
export function buyVersionRoute(ticker: string, mint: string) {
  return { pathname: '/swap/[id]', params: { id: ticker, side: 'buy', by: 'ticker', mint } } as const
}
