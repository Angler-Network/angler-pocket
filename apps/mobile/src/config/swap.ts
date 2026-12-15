// The quote of a swap is signed within the seconds the backend gives it; the clock of the screen ticks this often.
export const SWAP_CLOCK_MS = 1000

export const swap = {
  // What the Buy button of a notification spends, in USDC: the trade is prepared with it, and the wallet shows it before it signs.
  quickBuyAmount: '10',
  // The token a stock is bought and sold for: the quote token of the backend (SWAP_QUOTE_MINT), whose balance the screen shows
  // before there is a quote.
  quoteMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  quoteSymbol: 'USDC',
  // The amount chips: dollars of the quote token on a buy, percent of the holding on a sell (100 is the whole holding).
  buyChips: ['10', '25', '50', '100'],
  sellChipPercents: [25, 50, 100],
  // The quote is asked for by itself once the typed amount has not changed for this long.
  quoteDebounceMs: 500,
  // A trade that costs this many percent more than the price shown (or pays this many percent less) carries a warning.
  warnPriceGapPct: 1,
} as const
