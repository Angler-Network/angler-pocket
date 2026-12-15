// Primary .skr names and Seeker Genesis Tokens rarely change; spare the RPC on every mount.
export const WALLET_QUERY_STALE_MS = 60 * 60 * 1000

// Whether the backend serves recorded data is fixed for as long as it runs.
export const HEALTH_QUERY_STALE_MS = 10 * 60 * 1000

// Prices move constantly, but the API caches for a minute; refetching sooner only repeats the cached answer.
export const PORTFOLIO_QUERY_STALE_MS = 30 * 1000
// One retry rides out a passing blip; more would keep the loading state up for minutes on a dead server.
export const QUERY_RETRIES = 1

export const NEWS_QUERY_STALE_MS = 60 * 1000

// Candles and news move on the order of minutes; the backend caches them for CACHE_TTL_SECONDS as well.
export const TOKEN_QUERY_STALE_MS = 5 * 60 * 1000

// The venues of a stock and their 24h volume change slowly; the backend caches the Coingecko read as well.
export const STOCK_VENUES_QUERY_STALE_MS = 10 * 60 * 1000

// The estimate of the next open changes with the price; the backend builds it from the board it caches as well.
export const STOCK_NEXT_OPEN_QUERY_STALE_MS = 5 * 60 * 1000

// The versions of a stock change as slowly as its venues; the backend reads them from caches as well.
export const STOCK_VERSIONS_QUERY_STALE_MS = 10 * 60 * 1000

// Two versions moved since a headline over closed hourly candles: a quarter of an hour of staleness changes nothing.
export const HEADLINE_COMPARISON_QUERY_STALE_MS = 15 * 60 * 1000

// The feed follows the news and the moves; the backend caches them for CACHE_TTL_SECONDS as well.
export const AFTER_HOURS_QUERY_STALE_MS = 2 * 60 * 1000
