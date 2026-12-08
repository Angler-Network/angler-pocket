import { renameSync, writeFileSync } from 'node:fs'

import { createCoingeckoData } from '../src/coingecko'
import { loadConfig } from '../src/config'
import { AFTER_HOURS_FIXTURE } from '../src/after-hours/demo'
import { fixturesDir } from '../src/demo/schema'
import { fixtureJson, recordAfterHours } from './recording/after-hours'
import { retryingFetch } from './recording/retry'

// Records only the After Hours fixture. record-fixtures records it with the rest, in one run.
const config = loadConfig(process.env)
if (config.sec.userAgent === undefined) throw new Error('SEC_USER_AGENT is required to record the fixtures')
const fetchImpl = retryingFetch(config.upstreamTimeoutMs)
const { fixture, items, closedAtPublish } = await recordAfterHours(
  config,
  createCoingeckoData(config, fetchImpl),
  fetchImpl,
)

const target = `${fixturesDir}${AFTER_HOURS_FIXTURE}`
writeFileSync(`${target}.tmp`, `${fixtureJson(fixture)}\n`)
renameSync(`${target}.tmp`, target)
console.log(`recorded ${items} feed items (${closedAtPublish} published while the market was closed) to ${target}`)
