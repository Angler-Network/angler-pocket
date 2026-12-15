import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { z } from 'zod'

/** Where `scripts/gap-fit/fit-gap-model.ts` writes the model and the API reads it. */
export const GAP_MODEL_FILE = fileURLToPath(new URL('../../data/gap-model.json', import.meta.url))

const error = z.object({ mae: z.number().nonnegative(), hitRate: z.number().min(0).max(1).nullable() })

const bucketSchema = z.object({
  /** The hours to the open where the bucket begins (exclusive) and ends (inclusive); null for no end. */
  fromHours: z.number().nonnegative(),
  toHours: z.number().positive().nullable(),
  /** The samples the line was fitted on, and the sessions they come from. */
  trainSamples: z.number().int().nonnegative(),
  trainSessions: z.number().int().nonnegative(),
  /** The samples the scores are of, and the sessions they come from: all newer than the ones of the fit. */
  testSamples: z.number().int().nonnegative(),
  testSessions: z.number().int().nonnegative(),
  /** The line: the gap in percent is `intercept + slope x`, with x the move since the close in percent. Null with no fit. */
  line: z.object({ intercept: z.number(), slope: z.number() }).nullable(),
  /** The 10th and 90th percentile (or as set) of what the gap was above the line, on the test sessions, in percent. */
  residualLowPct: z.number().nullable(),
  residualHighPct: z.number().nullable(),
  /** False when the bucket has too few test samples: no estimate is given. */
  hasEstimate: z.boolean(),
  scores: z
    .object({
      model: error,
      /** The gap is none. It makes no call on the direction, so it has no hit rate. */
      noGap: error,
      /** The gap is the move so far. */
      moveSoFar: error,
    })
    .nullable(),
})

export const gapModelSchema = z.object({
  /** Names the fit: the day of the data and the commit of the code that fitted it. */
  version: z.string().min(1),
  fittedAt: z.iso.datetime(),
  codeVersion: z.string().min(1),
  data: z.object({
    from: z.iso.datetime(),
    to: z.iso.datetime(),
    tokens: z.number().int().positive(),
    sessions: z.number().int().positive(),
    trainSessions: z.number().int().nonnegative(),
    testSessions: z.number().int().nonnegative(),
    /** Samples with a move above the limit, left out of the fit. */
    leftOut: z.number().int().nonnegative(),
  }),
  settings: z.object({
    bucketEdgesHours: z.array(z.number().positive()).min(1),
    minSamples: z.number().int().positive(),
    testShare: z.number(),
    rangeLowPct: z.number(),
    maxAbsMovePct: z.number(),
  }),
  buckets: z.array(bucketSchema).min(2),
  /**
   * How much the line misses on each stock against the typical stock (1). The range of an estimate is the range of its
   * bucket times the scale of the stock; a stock that is not listed has the scale 1.
   */
  stockScales: z.record(z.string(), z.number().positive()).default({}),
})
export type GapModel = z.infer<typeof gapModelSchema>
export type GapBucket = GapModel['buckets'][number]

/** The fitted model, or null when the file is not there: the API then gives no estimate. A file that is there must be valid. */
export function loadGapModel(path: string = GAP_MODEL_FILE): GapModel | null {
  let text: string
  try {
    text = readFileSync(path, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
  return gapModelSchema.parse(JSON.parse(text))
}
