import { z } from 'zod'

import { slice } from './slice'

/** The two limits that every read of an upstream shares. */
export const upstream = slice(
  {
    CACHE_TTL_SECONDS: z.coerce.number().int().positive(),
    UPSTREAM_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  },
  (e) => ({
    cacheTtlSeconds: e.CACHE_TTL_SECONDS,
    upstreamTimeoutMs: e.UPSTREAM_TIMEOUT_MS,
  }),
)
