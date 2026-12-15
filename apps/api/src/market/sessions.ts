import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { z } from 'zod'

/** The start fails, and a test fails, when the sessions end within this many days. */
export const MIN_COVERAGE_DAYS = 30

const SESSIONS_FILE = fileURLToPath(new URL('../../data/market-sessions.json', import.meta.url))

const instant = z.iso.datetime().transform((value) => Date.parse(value))
const sessionList = z
  .array(z.tuple([instant, instant]))
  .min(2)
  .refine((rows) => rows.every(([open, close], i) => open < close && (rows[i - 1]?.[1] ?? 0) <= open), {
    error: 'sessions must be in order and must not overlap',
  })
  .transform((rows) => rows.map(([open, close]) => ({ open, close })))

/** The exchanges that scripts/tools/generate-market-sessions.py writes. */
const sessionsFileSchema = z.object({
  source: z.string(),
  generatedAt: z.iso.datetime(),
  exchanges: z.object({ XNYS: sessionList }),
})

export type SessionsFile = z.infer<typeof sessionsFileSchema>
export type Exchange = keyof SessionsFile['exchanges']

export function parseSessions(raw: unknown): SessionsFile {
  return sessionsFileSchema.parse(raw)
}

export function loadSessions(path: string = SESSIONS_FILE): SessionsFile {
  return parseSessions(JSON.parse(readFileSync(path, 'utf8')))
}
