import { z } from 'zod'

import { csv, slice } from './slice'

/** The Coingecko reads that are shared by every request: the ticker map, the stablecoin set and the SOL pool. */
export const marketData = slice(
  {
    TICKER_MAP_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
    STABLECOIN_CATEGORIES: z.string().default('stablecoins').transform(csv).pipe(z.array(z.string()).min(1)),
    STABLECOIN_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
    NATIVE_COIN_MAX_POOL_GAP_PCT: z.coerce.number().positive().default(1),
    NATIVE_COIN_POOL_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
  },
  (e) => ({
    tickerMap: { ttlSeconds: e.TICKER_MAP_TTL_SECONDS },
    stablecoins: { categories: e.STABLECOIN_CATEGORIES, ttlSeconds: e.STABLECOIN_TTL_SECONDS },
    /**
     * SOL is priced over all its markets; its candles come from the deepest pool of wrapped SOL whose price is within
     * `maxPoolGapPct` of that price. The pool is chosen again after `poolTtlSeconds`.
     */
    nativeCoin: { maxPoolGapPct: e.NATIVE_COIN_MAX_POOL_GAP_PCT, poolTtlSeconds: e.NATIVE_COIN_POOL_TTL_SECONDS },
  }),
)
