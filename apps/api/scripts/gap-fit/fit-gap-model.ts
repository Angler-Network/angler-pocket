import { execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import { createCoingeckoClient } from '../../src/coingecko/client'
import { createMarket } from '../../src/coingecko/market/market'
import { loadConfig } from '../../src/core/config'
import { fitBuckets, splitBySession } from './fit'
import { coverageByStock } from './range-scale'
import { loadFitSettings } from './settings'
import { GAP_MODEL_FILE, gapModelSchema, type GapModel } from '../../src/gap/model'
import { gapsBetween, gapSamples, indexQuarterHour, measureGap, type GapSample } from './samples'
import { loadSessions } from '../../src/market/sessions'
import { createMintMultipliers } from '../../src/solana/mint-multipliers'
import type { Fetch } from '../../src/core/upstream'
import { coverageTable, dataSummary, scoreTable } from './report'
import { deepPoolTokens } from './universe'
import { cachedHistory, HOURLY, perUiToken, QUARTER_HOUR, readHistory, secondsAgo } from './history'
import { retryingFetch } from '../record/retry'
import { MS_PER_SECOND } from '../../src/core/time'

/**
 * Fits the model of the next open gap on the past candles of the tokenized stocks with a deep pool, and writes
 * `data/gap-model.json` with its coefficients, its ranges and its scores on sessions it was not fitted on.
 *
 *   pnpm --filter @angler-pocket/api fit-gap-model            (reads the key from apps/api/.env)
 *   pnpm --filter @angler-pocket/api fit-gap-model --refresh  (ignores the candles kept from an earlier run)
 *
 * It reads the pool candles page by page (hourly and 15 minute, `GAP_HISTORY_DAYS` back) and keeps them in `.cache/gap-fit`
 * for a day, so a run that stops can start again where it was. Every number that decides the fit is in `settings.ts`.
 */
const CACHE_DIR = fileURLToPath(new URL('../../.cache/gap-fit', import.meta.url))
const CACHE_MAX_AGE_MS = 24 * 3_600_000

function codeVersion(): string {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return 'unknown'
  }
}

let calls = 0
const countingFetch = (inner: Fetch): Fetch => {
  return (input, init) => {
    calls += 1
    return inner(input, init)
  }
}

async function main() {
  const refresh = process.argv.includes('--refresh')
  const config = loadConfig(process.env)
  const gap = loadFitSettings(process.env)
  if (config.coingecko.apiKey === undefined)
    throw new Error('COINGECKO_API_KEY is required: run this from apps/api with a .env')
  const fetchImpl = countingFetch(retryingFetch(config.upstreamTimeoutMs))
  const client = createCoingeckoClient(config, fetchImpl)
  const multipliers = createMintMultipliers(
    {
      url: config.solanaRpcUrl,
      timeoutMs: config.rpcTimeoutMs,
      ttlMs: config.mintMultiplierTtlSeconds * MS_PER_SECOND,
      staleMs: config.mintMultiplierStaleSeconds * MS_PER_SECOND,
    },
    fetchImpl,
  )
  const market = createMarket(config, client, multipliers)
  const startedAt = Date.now()
  const fromSeconds = secondsAgo(gap.historyDays, startedAt)
  const nowSeconds = Math.floor(startedAt / MS_PER_SECOND)

  const tokens = await deepPoolTokens(config, client, market)
  if (tokens.length === 0)
    throw new Error(`no tokenized stock has a pool of at least ${config.afterHours.boardDeepPoolUsd} USD`)
  console.log(`${tokens.length} tokenized stocks with a pool of at least ${config.afterHours.boardDeepPoolUsd} USD`)

  const gaps = gapsBetween(loadSessions().exchanges.XNYS).filter(
    (session) => session.closeAt.getTime() >= fromSeconds * MS_PER_SECOND && session.openAt.getTime() <= startedAt,
  )
  if (gaps.length === 0)
    throw new Error('data/market-sessions.json has no session in the days to fit: regenerate it with a longer history')
  console.log(`${gaps.length} gaps between sessions in the last ${gap.historyDays} days`)

  const samples: GapSample[] = []
  let leftOut = 0
  for (const [index, token] of tokens.entries()) {
    const scaled = (await multipliers.read([token.mint])).get(token.mint)
    if (scaled === undefined) {
      console.warn(`[${index + 1}/${tokens.length}] ${token.ticker}: the multiplier of the mint is unknown, left out`)
      continue
    }
    const read = async (granularity: typeof HOURLY) => {
      const key = `${token.mint}-${granularity.unit}${granularity.aggregate}`
      const history = await cachedHistory(CACHE_DIR, key, refresh ? 0 : CACHE_MAX_AGE_MS, () =>
        readHistory(client, token.pool, token.mint, granularity, fromSeconds, nowSeconds, gap.fitRequestGapMs),
      )
      return { ...history, candles: perUiToken(history.candles, scaled, granularity, startedAt) }
    }
    const hourly = await read(HOURLY)
    const quarterHour = await read(QUARTER_HOUR)
    const series = { hourly: hourly.candles, quarterHour: indexQuarterHour(quarterHour.candles) }
    const before = samples.length
    for (const session of gaps) {
      const measured = measureGap(session, series)
      if (measured !== null && Math.abs(measured.gapPct) > gap.maxAbsMovePct) leftOut += 1
      samples.push(
        ...gapSamples(session, series, gap.maxAbsMovePct).map((sample) => ({ ...sample, ticker: token.ticker })),
      )
    }
    console.log(
      `[${index + 1}/${tokens.length}] ${token.ticker} ${token.symbol}: ${hourly.candles.length} hourly + ${quarterHour.candles.length} ` +
        `15 minute candles (${hourly.fromCache && quarterHour.fromCache ? 'kept from an earlier run' : 'read'}), ${samples.length - before} samples, ${calls} calls so far`,
    )
  }

  const settings = {
    bucketEdgesHours: [...gap.bucketEdgesHours],
    minSamples: gap.minSamples,
    testShare: gap.testShare,
    rangeLowPct: gap.rangeLowPct,
    maxAbsMovePct: gap.maxAbsMovePct,
  }
  const { buckets, stockScales, trainSessions, testSessions } = fitBuckets(samples, settings)
  const opens = [...new Set(samples.map((sample) => sample.openAtMs))].sort((a, b) => a - b)
  const first = opens[0]
  const last = opens.at(-1)
  if (first === undefined || last === undefined) throw new Error('no session had candles: nothing to fit')
  const version = codeVersion()
  const model: GapModel = gapModelSchema.parse({
    version: `${new Date(last).toISOString().slice(0, 10)}-${version}`,
    fittedAt: new Date().toISOString(),
    codeVersion: version,
    data: {
      from: new Date(first).toISOString(),
      to: new Date(last).toISOString(),
      tokens: tokens.length,
      sessions: opens.length,
      trainSessions,
      testSessions,
      leftOut,
    },
    settings,
    buckets,
    stockScales,
  })
  mkdirSync(dirname(GAP_MODEL_FILE), { recursive: true })
  writeFileSync(GAP_MODEL_FILE, `${JSON.stringify(model, null, 2)}\n`)

  console.log(`\n${scoreTable(model)}\n\n${dataSummary(model)}`)
  // The same fit with one range for every stock, to show what the scale changes on the test sessions.
  const pooled = fitBuckets(
    samples.map(({ openAtMs, hoursToOpen, movePct, gapPct }) => ({ openAtMs, hoursToOpen, movePct, gapPct })),
    settings,
  )
  const { test } = splitBySession(samples, settings.testShare)
  const edges = settings.bucketEdgesHours
  console.log(
    `\n${coverageTable(coverageByStock(test, pooled.buckets, edges, {}), coverageByStock(test, buckets, edges, stockScales), stockScales)}`,
  )
  console.log(`wrote ${GAP_MODEL_FILE}; ${calls} requests in ${Math.round((Date.now() - startedAt) / MS_PER_SECOND)} s`)
}

await main()
