import { z } from 'zod'

import { MS_PER_SECOND } from '../time'
import { slice } from './slice'

export const rateLimit = slice(
  {
    RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().positive().default(60),
    RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(120),
    RATE_LIMIT_RPC_MAX_REQUESTS: z.coerce.number().int().positive().default(30),
    RATE_LIMIT_SWAP_MAX_REQUESTS: z.coerce.number().int().positive().default(6),
    RATE_LIMIT_MAX_CLIENTS: z.coerce.number().int().positive().default(10_000),
    RATE_LIMIT_PROXY_HOPS: z.coerce.number().int().nonnegative().default(0),
  },
  (e) => ({
    rateLimit: {
      windowMs: e.RATE_LIMIT_WINDOW_SECONDS * MS_PER_SECOND,
      maxRequests: e.RATE_LIMIT_MAX_REQUESTS,
      rpcMaxRequests: e.RATE_LIMIT_RPC_MAX_REQUESTS,
      swapMaxRequests: e.RATE_LIMIT_SWAP_MAX_REQUESTS,
      maxClients: e.RATE_LIMIT_MAX_CLIENTS,
      proxyHops: e.RATE_LIMIT_PROXY_HOPS,
    },
  }),
)
