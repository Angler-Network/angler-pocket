import { z } from 'zod'

import { parseEnv } from '../../src/core/config/parse'

/** The numbers that decide the fit. Only `fit-gap-model` reads them, so the server does not carry them. */
const settingsSchema = z
  .object({
    GAP_BUCKET_EDGES_HOURS: z
      .string()
      .default('2,8,24,48')
      .transform((value) => value.split(',').map((edge) => Number(edge.trim())))
      .pipe(z.array(z.number().positive()).min(1)),
    GAP_MIN_SAMPLES: z.coerce.number().int().positive().default(200),
    GAP_TEST_SHARE: z.coerce.number().min(0.05).max(0.5).default(0.25),
    GAP_RANGE_LOW_PCT: z.coerce.number().min(1).max(49).default(10),
    GAP_MAX_ABS_MOVE_PCT: z.coerce.number().positive().default(25),
    GAP_HISTORY_DAYS: z.coerce.number().int().positive().default(365),
    GAP_FIT_REQUEST_GAP_MS: z.coerce.number().int().nonnegative().default(150),
  })
  .transform((e) => ({
    /** The hours to the open where one bucket of the model ends and the next begins; the last bucket has no end. */
    bucketEdgesHours: e.GAP_BUCKET_EDGES_HOURS,
    /** A bucket with fewer test samples than this has no estimate. */
    minSamples: e.GAP_MIN_SAMPLES,
    /** The share of the newest sessions that the model is tested on and not fitted on. */
    testShare: e.GAP_TEST_SHARE,
    /** The range of an estimate is this percentile and its mirror (100 minus it) of the out-of-sample errors. */
    rangeLowPct: e.GAP_RANGE_LOW_PCT,
    /** A session whose move since the close is larger than this is left out of the fit: a multiplier step or a bad candle. */
    maxAbsMovePct: e.GAP_MAX_ABS_MOVE_PCT,
    /** The fit reads this many days of candles. */
    historyDays: e.GAP_HISTORY_DAYS,
    /** The pause between two Coingecko calls of the fit. */
    fitRequestGapMs: e.GAP_FIT_REQUEST_GAP_MS,
  }))

export function loadFitSettings(env: Record<string, string | undefined>) {
  return parseEnv(settingsSchema, env)
}
