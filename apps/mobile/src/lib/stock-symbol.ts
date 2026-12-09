/**
 * The symbol of a tokenized stock the way its issuer writes it, for example "NVDAx". Coingecko lower-cases every
 * symbol; the ticker is upper case and the issuer suffix ("x", "on", "r") keeps its case.
 */
export function formatStockSymbol(symbol: string, ticker: string): string {
  const upperTicker = ticker.toUpperCase()
  if (!symbol.toUpperCase().startsWith(upperTicker)) return symbol.toUpperCase()
  return upperTicker + symbol.slice(ticker.length).toLowerCase()
}
