// The most items the API serves in one /news answer (MAX_LIMIT in apps/api): the feed is as long as it can be.
export const NEWS_FEED_LIMIT = 50
// One filter chip per held token, biggest positions first; a wallet can hold hundreds of tokens.
export const NEWS_FILTER_CHIPS = 10

// News ages read "5m ago"; once a minute is fine enough.
export const NEWS_CLOCK_MS = 60 * 1000

// The countdown in the header of the Markets screen; the last minutes show the minute, so it ticks well inside one.
export const MARKET_CLOCK_MS = 15 * 1000

// A feed that still says closed after the next open is refetched this often until the backend cache catches up.
export const MARKET_REFRESH_RETRY_MS = 30 * 1000

// After the bell the moves since the close rest on a candle that has hardly begun and read 0.00% for most stocks. For
// this long the Markets screen sorts by liquidity and says "Just closed" instead of a move.
export const JUST_CLOSED_MS = 30 * 60 * 1000

// While a close is that fresh the feed is read again this often, so the moves appear as they happen.
export const JUST_CLOSED_REFETCH_MS = 60 * 1000

export const marketClock = {
  // US exchanges (NYSE, Nasdaq) keep New York time. The calendar gives the instants; this names the zone to show them in.
  timeZone: 'America/New_York',
  zoneLabel: 'ET',
} as const

// Stocks the empty Following list offers to follow, the most liquid first.
export const FOLLOW_SUGGESTIONS = 5

// Rows of a holdings card before its "Show all" row, as the wallet table of Angler Trade folds the rest away.
export const PORTFOLIO_VISIBLE_ROWS = 8

export const board = {
  // The last board is kept here, so the screen shows it at once on the next start.
  storageKey: 'angler-pocket.board',
  skeletonRows: 8,
} as const

// The limits of the backend search (`/stocks/search`): a query outside them is refused with a 400.
export const stockSearch = {
  minLength: 1,
  maxLength: 40,
  debounceMs: 300,
  staleMs: 60 * 1000,
} as const

// The line in a row of the board, in dp.
export const sparkline = {
  width: 64,
  height: 28,
  strokeWidth: 1.5,
} as const

export const following = {
  storageKey: 'angler-pocket.following',
  // Set when the first Follow has asked for alerts, so the question comes once.
  alertsPromptKey: 'angler-pocket.follow-alerts-asked',
} as const

// Fewer stories than this since the close and the News segment says it is quiet and opens the earlier stories.
export const QUIET_NEWS_BELOW = 3

// A version counts as one to buy when the top pool of its token holds at least this many USD.
export const STOCK_VERSION_MIN_LIQUIDITY_USD = 100_000
