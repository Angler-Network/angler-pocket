import { readdirSync, readFileSync, statSync } from 'node:fs'

import { smartWalletsSchema } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'
import type { z } from 'zod'

import { afterHoursFixtureSchema } from '../after-hours/demo'
import { earningsFixtureSchema } from '../earnings/demo'
import {
  fixturesDir,
  manifestSchema,
  newsFileSchema,
  ohlcvFileSchema,
  snapshotsFileSchema,
  walletFileSchema,
} from './schema'

/** Every recorded file, by the schema that the code reads it with. A file that no entry names fails the test. */
const SCHEMAS: [RegExp, z.ZodType][] = [
  [/^manifest\.json$/, manifestSchema],
  [/^after-hours\.json$/, afterHoursFixtureSchema],
  [/^earnings\.json$/, earningsFixtureSchema],
  [/^smart-wallets\.json$/, smartWalletsSchema],
  [/^angler\/[^/]+\.json$/, newsFileSchema],
  [/^ohlcv\/[^/]+\.json$/, ohlcvFileSchema],
  [/^portfolio\/wallet\.json$/, walletFileSchema],
  [/^portfolio\/snapshots\.json$/, snapshotsFileSchema],
]

// Whatever its extension, a file that is not the README of the folder is a fixture and needs a schema.
const files = readdirSync(fixturesDir, { recursive: true, encoding: 'utf8' })
  .filter((path) => statSync(`${fixturesDir}${path}`).isFile() && path !== 'README.md')
  .sort()

describe('the committed fixtures', () => {
  it.each(files)('%s parses with the schema that the code reads it with', (path) => {
    const schema = SCHEMAS.find(([pattern]) => pattern.test(path))?.[1]
    expect(schema, `no schema names ${path}: add it to SCHEMAS`).toBeDefined()
    const parsed = schema?.safeParse(JSON.parse(readFileSync(`${fixturesDir}${path}`, 'utf8')))
    expect(parsed?.success, parsed?.error?.message).toBe(true)
  })
})
