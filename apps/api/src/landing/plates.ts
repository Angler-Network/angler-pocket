import type { AfterHoursFeed, Board, MarketState } from '@angler-pocket/shared'

import type { Config } from '../config'

/** A row of the board plate: what a Markets row of the app shows. */
type PlateRow = {
  ticker: string
  company: string
  logoUrl: string | null
  priceUsd: number | null
  movePct: number
  series: number[]
}

/** The stock of the quote plate, with the gap of its Solana pool to the price on all venues when the board has it. */
type PlateQuote = {
  ticker: string
  company: string
  symbol: string
  logoUrl: string | null
  priceUsd: number | null
  movePct: number
  gapPct: number | null
}

/** The story of the alert plate. */
type PlateAlert = { ticker: string; headline: string; movePct: number | null }

/** What the three phones of the page draw; any part is null when its data could not be read. */
export type Plates = {
  market: Pick<MarketState, 'isOpen' | 'lastCloseAt' | 'nextOpenAt' | 'nextCloseAt'> | null
  stockCount: number
  rows: PlateRow[]
  quote: PlateQuote | null
  alert: PlateAlert | null
}

/** "NVDAx": the symbol as its issuer writes it, as the app does. Coingecko lower-cases symbols; the ticker is upper case. */
function stockSymbol(symbol: string, ticker: string): string {
  if (!symbol.toUpperCase().startsWith(ticker.toUpperCase())) return symbol.toUpperCase()
  return ticker.toUpperCase() + symbol.slice(ticker.length).toLowerCase()
}

export const NO_PLATES: Plates = { market: null, stockCount: 0, rows: [], quote: null, alert: null }

type PlateLimits = Pick<Config['landing'], 'plateRows' | 'quoteTicker'>

/**
 * The data of the phone plates from the board and the feed: the first rows of the board, the quote stock (the configured
 * ticker, else the first row), and the newest story about it with a move (else the newest story with a move).
 */
export function toPlates(board: Board | null, feed: AfterHoursFeed | null, limits: PlateLimits): Plates {
  const entries = board?.items ?? []
  const rows = entries.slice(0, limits.plateRows).map((entry) => ({
    ticker: entry.ticker,
    company: entry.company,
    logoUrl: entry.logoUrl ?? entry.token.logoUrl,
    priceUsd: entry.token.priceUsd,
    movePct: entry.moveSinceLastClosePct,
    series: entry.series,
  }))
  const chosen = entries.find((entry) => entry.ticker === limits.quoteTicker) ?? entries[0]
  const quote =
    chosen === undefined
      ? null
      : {
          ticker: chosen.ticker,
          company: chosen.company,
          symbol: stockSymbol(chosen.token.symbol, chosen.ticker),
          logoUrl: chosen.logoUrl ?? chosen.token.logoUrl,
          priceUsd: chosen.token.priceUsd,
          movePct: chosen.moveSinceLastClosePct,
          gapPct: chosen.allVenues?.poolGapPct ?? null,
        }
  const stories = [...(feed?.items ?? [])]
    .filter((item) => item.moveSinceLastClosePct !== null)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  const story = stories.find((item) => item.ticker === quote?.ticker) ?? stories[0]
  const market = board?.market ?? feed?.items[0]?.market ?? null
  return {
    market,
    stockCount: entries.length,
    rows,
    quote,
    alert:
      story === undefined
        ? null
        : { ticker: story.ticker, headline: story.title, movePct: story.moveSinceLastClosePct },
  }
}
