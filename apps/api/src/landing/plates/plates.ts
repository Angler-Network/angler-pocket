import type { Board, MarketState } from '@angler-pocket/shared'

import type { Config } from '../../core/config'
import type { PickedStory } from '../alert-pick'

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

/** The story of the alert plate: the top pick, with the move it was picked by and what that move is measured from. */
type PlateAlert = { ticker: string; headline: string; movePct: number; since: PickedStory['since'] }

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
 * The data of the phone plates: the first rows of the board, the top picked story that the board lists (the alert), and
 * the quote of the same stock. With no such story, the quote is the configured ticker, else the first row.
 */
export function toPlates(
  board: Board | null,
  market: Plates['market'],
  stories: readonly PickedStory[],
  limits: PlateLimits,
): Plates {
  const entries = board?.items ?? []
  const rows = entries.slice(0, limits.plateRows).map((entry) => ({
    ticker: entry.ticker,
    company: entry.company,
    logoUrl: entry.logoUrl ?? entry.token.logoUrl,
    priceUsd: entry.token.priceUsd,
    movePct: entry.moveSinceLastClosePct,
    series: entry.series,
  }))
  // The alert and the quote follow each other on the page, so they must be the same stock: the quote is the stock of the
  // first story that the board also lists, and the configured ticker only when no story does (the alert then names no story).
  const top =
    entries.length === 0
      ? stories[0]
      : stories.find((story) => entries.some((entry) => entry.ticker === story.item.ticker))
  const chosen = entries.find((entry) => entry.ticker === (top?.item.ticker ?? limits.quoteTicker)) ?? entries[0]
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
  return {
    market,
    stockCount: entries.length,
    rows,
    quote,
    alert:
      top === undefined
        ? null
        : { ticker: top.item.ticker, headline: top.item.title, movePct: top.movePct, since: top.since },
  }
}
