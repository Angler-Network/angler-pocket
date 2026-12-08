import { renameSync, writeFileSync } from 'node:fs'

import { createCoingeckoData } from '../src/coingecko'
import { loadConfig } from '../src/config'
import { fixturesDir } from '../src/demo/schema'
import { EARNINGS_FIXTURE } from '../src/earnings/demo'
import { fixtureJson } from './recording/after-hours'
import { recordEarnings } from './recording/earnings'
import { retryingFetch } from './recording/retry'

// Records only the earnings fixture. record-fixtures records it with the rest, in one run.
const config = loadConfig(process.env)
if (config.sec.userAgent === undefined) throw new Error('SEC_USER_AGENT is required to record the fixtures')
const fetchImpl = retryingFetch(config.upstreamTimeoutMs)
const { fixture, events } = await recordEarnings(config, createCoingeckoData(config, fetchImpl), fetchImpl)

const target = `${fixturesDir}${EARNINGS_FIXTURE}`
writeFileSync(`${target}.tmp`, `${fixtureJson(fixture)}\n`)
renameSync(`${target}.tmp`, target)
console.log(`recorded ${events} earnings events as of ${fixture.asOf} to ${target}`)
