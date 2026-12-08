import { renameSync, writeFileSync } from 'node:fs'

import { createCoingeckoData } from '../src/coingecko'
import { loadConfig } from '../src/config'
import { AFTER_HOURS_FIXTURE } from '../src/after-hours/demo'
import { fixturesDir } from '../src/demo/schema'
import { fixtureJson, recordAfterHours } from './recording/after-hours'
import { recordCharts, writeCharts } from './recording/charts'
import { assertMarketClosed, forced } from './recording/market-guard'
import { retryingFetch } from './recording/retry'

// Records only the After Hours fixture and the charts of its tokens. record-fixtures records it with the rest, in one run.
assertMarketClosed(new Date(), forced(process.argv))
const config = loadConfig(process.env)
if (config.sec.userAgent === undefined) throw new Error('SEC_USER_AGENT is required to record the fixtures')
const fetchImpl = retryingFetch(config.upstreamTimeoutMs)
const coingecko = createCoingeckoData(config, fetchImpl)
const { fixture, items, closedAtPublish, mints } = await recordAfterHours(config, coingecko, fetchImpl)
const charts = await recordCharts(coingecko.market, mints)

const target = `${fixturesDir}${AFTER_HOURS_FIXTURE}`
writeFileSync(`${target}.tmp`, `${fixtureJson(fixture)}\n`)
renameSync(`${target}.tmp`, target)
writeCharts(fixturesDir, charts)
console.log(`recorded ${items} feed items (${closedAtPublish} published while the market was closed) to ${target}`)
console.log(`recorded the charts of ${charts.size} of its ${mints.length} tokens`)
