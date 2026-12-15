import { z } from 'zod'

import { optionalSecret, slice } from './slice'

const KEY_HEADERS = {
  demo: 'x-cg-demo-api-key',
  pro: 'x-cg-pro-api-key',
} as const

export const PRO_HOST_PREFIX = 'pro-api.'

export const coingecko = slice(
  {
    COINGECKO_BASE_URL: z.httpUrl(),
    COINGECKO_PLAN: z.enum(['demo', 'pro']),
    COINGECKO_API_KEY: optionalSecret,
    COINGECKO_USAGE_LOG_SECONDS: z.coerce.number().int().nonnegative().default(60),
  },
  (e) => ({
    coingecko: {
      baseUrl: e.COINGECKO_BASE_URL,
      plan: e.COINGECKO_PLAN,
      apiKey: e.COINGECKO_API_KEY,
      keyHeader: KEY_HEADERS[e.COINGECKO_PLAN],
      usageLogSeconds: e.COINGECKO_USAGE_LOG_SECONDS,
    },
  }),
)
