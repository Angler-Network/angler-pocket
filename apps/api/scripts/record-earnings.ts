import { renameSync, writeFileSync } from 'node:fs'

import { createCoingeckoData } from '../src/coingecko'
import { loadConfig } from '../src/config'
import { fixturesDir } from '../src/demo/schema'
import { EARNINGS_FIXTURE } from '../src/earnings/demo'
import { fixtureJson } from './recording/after-hours'
import { recordCharts, writeCharts } from './recording/charts'
import { recordEarnings } from './recording/earnings'
import { assertMarketClosed, forced } from './recording/market-guard'
import { retryingFetch } from './recording/retry'

// Records only the earnings fixture and the charts of its tokens. record-fixtures records it with the rest, in one run.
assertMarketClosed(new Date(), forced(process.argv))
const config = loadConfig(process.env)
if (config.sec.userAgent === undefined) throw new Error('SEC_USER_AGENT is required to record the fixtures')
const fetchImpl = retryingFetch(config.upstreamTimeoutMs)
const coingecko = createCoingeckoData(config, fetchImpl)
const { fixture, events, mints } = await recordEarnings(config, coingecko, fetchImpl)
const charts = await recordCharts(coingecko.market, mints)

const target = `${fixturesDir}${EARNINGS_FIXTURE}`
writeFileSync(`${target}.tmp`, `${fixtureJson(fixture)}\n`)
renameSync(`${target}.tmp`, target)
writeCharts(fixturesDir, charts)
console.log(`recorded ${events} earnings events as of ${fixture.asOf} to ${target}`)
console.log(`recorded the charts of ${charts.size} of its ${mints.length} tokens`)
