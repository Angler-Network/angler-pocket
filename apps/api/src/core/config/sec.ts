import { z } from 'zod'

import { optionalSecret, slice } from './slice'

export const sec = slice(
  {
    SEC_BASE_URL: z.httpUrl().default('https://www.sec.gov'),
    SEC_USER_AGENT: optionalSecret,
    SEC_DATA_BASE_URL: z.httpUrl().default('https://data.sec.gov'),
    SEC_TICKERS_TTL_SECONDS: z.coerce.number().int().positive().default(21_600),
    SEC_SUBMISSIONS_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    SEC_REQUEST_GAP_MS: z.coerce.number().int().nonnegative().default(120),
    SEC_MAX_WAIT_MS: z.coerce.number().int().positive().default(10_000),
  },
  (e) => ({
    sec: {
      baseUrl: e.SEC_BASE_URL,
      dataBaseUrl: e.SEC_DATA_BASE_URL,
      userAgent: e.SEC_USER_AGENT,
      tickersTtlSeconds: e.SEC_TICKERS_TTL_SECONDS,
      submissionsTtlSeconds: e.SEC_SUBMISSIONS_TTL_SECONDS,
      requestGapMs: e.SEC_REQUEST_GAP_MS,
      maxWaitMs: e.SEC_MAX_WAIT_MS,
    },
  }),
)
