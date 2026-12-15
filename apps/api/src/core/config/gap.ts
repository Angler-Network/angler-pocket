import { z } from 'zod'

import { slice } from './slice'

/** The model of the next open gap is fitted by `scripts/gap-fit`, which reads its own settings. */
export const gap = slice(
  {
    GAP_GRADE_WINDOW_HOURS: z.coerce.number().positive().default(24),
    GAP_LOG_URL: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.httpUrl().default('https://raw.githubusercontent.com/Angler-Network/angler-pocket/gap-log'),
    ),
    GAP_LOG_TTL_SECONDS: z.coerce.number().int().positive().default(1800),
    GAP_LOG_LOOKBACK_DAYS: z.coerce.number().int().positive().default(90),
  },
  (e) => ({
    gap: {
      /** The price at the latest bell is read for the grade of an estimate for this long after the bell. */
      gradeWindowHours: e.GAP_GRADE_WINDOW_HOURS,
      /** The raw files of the `gap-log` branch (estimates and grades), with no trailing slash. */
      logUrl: e.GAP_LOG_URL.replace(/\/$/, ''),
      logTtlSeconds: e.GAP_LOG_TTL_SECONDS,
      /** The track record reads the opens of this many days back. */
      logLookbackDays: e.GAP_LOG_LOOKBACK_DAYS,
    },
  }),
)
