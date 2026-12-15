import { z } from 'zod'

import { blankToUndefined, optionalSecret, slice } from './slice'

export const demo = slice(
  {
    ANGLER_API_KEY: optionalSecret,
    DEMO_MODE: z.preprocess(blankToUndefined, z.stringbool().optional()),
  },
  (e) => ({ demo: isDemo(e) }),
)

/** Demo mode is on when `DEMO_MODE` says so, and else whenever there is no Angler key. */
export function isDemo(env: { DEMO_MODE?: boolean | undefined; ANGLER_API_KEY?: string | undefined }): boolean {
  return env.DEMO_MODE ?? env.ANGLER_API_KEY === undefined
}
