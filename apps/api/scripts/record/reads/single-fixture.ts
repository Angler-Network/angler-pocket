import { renameSync, writeFileSync } from 'node:fs'

import { createCoingeckoData, type CoingeckoData } from '../../../src/coingecko'
import { loadConfig, type Config } from '../../../src/core/config'
import { fixturesDir } from '../../../src/demo/schema'
import type { Fetch } from '../../../src/core/upstream'
import { fixtureJson } from './after-hours'
import { type KnownSeries, recordCharts, writeCharts } from './charts'
import { assertMarketClosed, forced } from '../market-guard'
import { retryingFetch } from '../retry'

type Recording = { fixture: object; mints: readonly string[]; known?: KnownSeries }

/**
 * Records one fixture and the charts of its tokens, as the standalone scripts do. record-fixtures records every fixture in
 * one run instead. `summary` is the first line printed, after both files are written.
 */
export async function recordSingleFixture<R extends Recording>(
  file: string,
  record: (config: Config, coingecko: CoingeckoData, fetchImpl: Fetch) => Promise<R>,
  summary: (recording: R, target: string) => string,
): Promise<void> {
  assertMarketClosed(new Date(), forced(process.argv))
  const config = loadConfig(process.env)
  if (config.sec.userAgent === undefined) throw new Error('SEC_USER_AGENT is required to record the fixtures')
  const fetchImpl = retryingFetch(config.upstreamTimeoutMs)
  const coingecko = createCoingeckoData(config, fetchImpl)
  const recording = await record(config, coingecko, fetchImpl)
  const charts = await recordCharts(coingecko.market, recording.mints, recording.known ?? null)

  const target = `${fixturesDir}${file}`
  writeFileSync(`${target}.tmp`, `${fixtureJson(recording.fixture)}\n`)
  renameSync(`${target}.tmp`, target)
  writeCharts(fixturesDir, charts)
  console.log(summary(recording, target))
  console.log(`recorded the charts of ${charts.size} of its ${recording.mints.length} tokens`)
}
