import { z } from 'zod'

import { importanceScore, slice } from './slice'

// The moves of the After Hours feed come from 7 days of hourly candles.
const MAX_WINDOW_HOURS = 168

export const afterHours = slice(
  {
    AFTER_HOURS_NEWS_LIMIT: z.coerce.number().int().positive().default(500),
    AFTER_HOURS_MIN_IMPORTANCE: importanceScore.default(50),
    AFTER_HOURS_WINDOW_HOURS: z.coerce.number().int().positive().max(MAX_WINDOW_HOURS).default(120),
    AFTER_HOURS_MAX_PAGES: z.coerce.number().int().positive().default(10),
    AFTER_HOURS_DEGRADED_TTL_SECONDS: z.coerce.number().int().positive().default(10),
    AFTER_HOURS_SESSION_MOVE_MINUTES: z.coerce.number().int().positive().default(60),
    AFTER_HOURS_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    AFTER_HOURS_LIQUIDITY_FLOOR_USD: z.coerce.number().nonnegative().default(10_000),
    AFTER_HOURS_MAX_REFERENCE_GAP_PCT: z.coerce.number().positive().default(5),
    AFTER_HOURS_NOTE_REFERENCE_GAP_PCT: z.coerce.number().positive().default(1),
    BOARD_SPARKLINE_POINTS: z.coerce.number().int().min(2).default(30),
    BOARD_DEEP_POOL_USD: z.coerce.number().nonnegative().default(250_000),
    STOCK_SEARCH_LIMIT: z.coerce.number().int().positive().default(20),
  },
  (e) => ({
    afterHours: {
      newsLimit: e.AFTER_HOURS_NEWS_LIMIT,
      windowHours: e.AFTER_HOURS_WINDOW_HOURS,
      minImportance: e.AFTER_HOURS_MIN_IMPORTANCE,
      maxPages: e.AFTER_HOURS_MAX_PAGES,
      degradedTtlSeconds: e.AFTER_HOURS_DEGRADED_TTL_SECONDS,
      cacheTtlSeconds: e.AFTER_HOURS_CACHE_TTL_SECONDS,
      /** The moves around the opening bell are read while the exchange is open and this long after the close. */
      sessionMoveMinutes: e.AFTER_HOURS_SESSION_MOVE_MINUTES,
      /** A stock whose top pool holds less than this has no reliable price: it is left out of the feed and the swap route. */
      liquidityFloorUsd: e.AFTER_HOURS_LIQUIDITY_FLOOR_USD,
      /** A stock whose pool price is more than this percent from the Coingecko all-venue price is left out the same way. */
      maxReferenceGapPct: e.AFTER_HOURS_MAX_REFERENCE_GAP_PCT,
      /** A stock that is kept but whose pool price is more than this percent from the reference carries the all-venue price and a note. */
      noteReferenceGapPct: e.AFTER_HOURS_NOTE_REFERENCE_GAP_PCT,
      /** The most prices in the sparkline of a board row. */
      boardSparklinePoints: e.BOARD_SPARKLINE_POINTS,
      /** A board row whose top pool holds at least this (USD), with no gap note, ranks in the first group of Movers. */
      boardDeepPoolUsd: e.BOARD_DEEP_POOL_USD,
      /** The most results of a stock search. */
      searchLimit: e.STOCK_SEARCH_LIMIT,
    },
  }),
)
