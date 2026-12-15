import { createCoingeckoMarket } from '../src/coingecko'
import type { Config } from '../src/core/config'
import { createPortfolioService } from '../src/portfolio/service'
import { portfolioRoutes } from '../src/routes/wallet/portfolio'
import type { MintMultipliers } from '../src/solana/mint-multipliers'
import type { ScaledUiAmount } from '../src/solana/scaled-ui'
import type { Fetch } from '../src/core/upstream'
import { createPortfolioDeps } from '../src/wiring/portfolio'

const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const ADDRESS_LENGTH = 44

/** Deterministic valid-looking Solana address for index `n`. */
export function address(n: number): string {
  let state = n + 1
  return Array.from({ length: ADDRESS_LENGTH }, () => {
    state = (state * 1_103_515_245 + 12_345) % 2 ** 31
    return BASE58[Math.floor(state / 2 ** 8) % BASE58.length]
  }).join('')
}

export const testConfig: Config = {
  port: 0,
  coingecko: {
    baseUrl: 'https://coingecko.test/api/v3',
    plan: 'demo',
    apiKey: 'test-key',
    keyHeader: 'x-cg-demo-api-key',
    usageLogSeconds: 0,
  },
  angler: { baseUrl: 'https://angler.test', apiKey: undefined },
  solanaRpcUrl: 'https://rpc.test',
  rpcTimeoutMs: 1000,
  cacheTtlSeconds: 60,
  mintMultiplierTtlSeconds: 300,
  mintMultiplierStaleSeconds: 86_400,
  upstreamTimeoutMs: 1000,
  portfolio: { minValueUsd: 1, minLiquidityUsd: 1000, maxTokens: 100 },
  sec: {
    baseUrl: 'https://www.sec.gov',
    dataBaseUrl: 'https://data.sec.gov',
    userAgent: 'AnglerPocketTest test@example.test',
    tickersTtlSeconds: 3600,
    submissionsTtlSeconds: 300,
    requestGapMs: 0,
    maxWaitMs: 10_000,
  },
  afterHours: {
    newsLimit: 50,
    windowHours: 120,
    minImportance: 50,
    maxPages: 5,
    degradedTtlSeconds: 5,
    cacheTtlSeconds: 60,
    sessionMoveMinutes: 60,
    liquidityFloorUsd: 10_000,
    maxReferenceGapPct: 5,
    noteReferenceGapPct: 1,
    boardSparklinePoints: 30,
    boardDeepPoolUsd: 250_000,
    searchLimit: 20,
  },
  tickerMap: { ttlSeconds: 600 },
  stablecoins: { categories: ['stablecoins'], ttlSeconds: 600 },
  nativeCoin: { maxPoolGapPct: 1, poolTtlSeconds: 600 },
  landing: {
    host: 'pocket.example.test',
    releaseApiUrl: 'https://api.example.test/releases/latest',
    repoUrl: 'https://github.example.test/pocket',
    apiUrl: 'https://api.pocket.example.test',
    releaseTtlSeconds: 600,
    marqueeStocks: 3,
    alertCards: 2,
    alertMinMovePct: 1,
    alertSkipPatterns: [/\bcan jump\b/i, /\bforecasts?\b/i],
    marketTimeoutMs: 50,
    repoApiUrl: 'https://api.example.test/repos/pocket',
    starsTtlSeconds: 3600,
    demoVideoUrl: undefined,
    embeds: { youtube: 'https://youtube.example.test/embed/', vimeo: 'https://vimeo.example.test/video/' },
    links: {
      angler: 'https://angler.example.test',
      coingecko: 'https://coingecko.example.test',
    },
    exchangeTimeZone: 'America/New_York',
    exchangeZoneLabel: 'ET',
    quoteTicker: 'NVDA',
    quoteUsdc: 10,
    plateRows: 3,
  },
  news: {
    maxMints: 5,
    minEntityConfidence: 0.95,
    languages: ['en'],
    maxAgeMs: 30 * 86_400_000,
    maxCoinTags: 5,
    maxEquityTags: 3,
  },
  firstPublication: { windowHours: 48, maxPages: 10, refreshSeconds: 60, overlapMinutes: 30 },
  alerts: { minImportance: 35 },
  smartWallets: {
    moversBaseUrl: 'https://movers.test',
    ttlSeconds: 300,
    maxWallets: 300,
    pageSize: 100,
    lookbackHours: 48,
    newsWindowHours: 1,
    minBuyUsd: 5,
    maxSignatures: 20,
    cacheSeconds: 0,
    txCacheSeconds: 600,
    rpcConcurrency: 4,
    maxPendingCalls: 500,
  },
  rateLimit: {
    windowMs: 60_000,
    maxRequests: 1000,
    rpcMaxRequests: 1000,
    swapMaxRequests: 1000,
    maxClients: 100,
    proxyHops: 0,
  },
  swap: {
    jupiterBaseUrl: 'https://jupiter.test/swap/v2',
    jupiterApiKey: undefined,
    quoteMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    slippageBps: 50,
    maxPriceImpactPct: 5,
    warnPriceImpactPct: 1,
    mintCacheSize: 10,
    jupiterMaxCallsPerMinute: 100,
    quoteTtlSeconds: 30,
    minPriorityMicroLamports: 20_000,
    maxPriorityLamports: 500_000,
  },
  gap: {
    bucketEdgesHours: [2, 8, 24, 48],
    minSamples: 200,
    testShare: 0.25,
    rangeLowPct: 10,
    maxAbsMovePct: 25,
    historyDays: 365,
    fitRequestGapMs: 0,
    gradeWindowHours: 24,
    logUrl: undefined,
    logTtlSeconds: 1800,
    logLookbackDays: 90,
  },
  demo: true,
  publicUrl: undefined,
  commit: null,
}

/** Multipliers of mints without a scaled UI amount, or the given ones, for tests that do not read the chain. */
export function fixedMultipliers(scaled: Record<string, ScaledUiAmount> = {}): MintMultipliers {
  return { read: (mints) => Promise.resolve(new Map(mints.map((mint) => [mint, scaled[mint] ?? null]))) }
}

/** Answers `getMultipleAccounts` on `rpc.test` as mints without a scaled UI amount, and passes every other call on. */
export function withChainReads(fetchImpl: Fetch): Fetch {
  return (input, init) => {
    if (requestUrl(input).hostname !== 'rpc.test') return fetchImpl(input, init)
    const { params } = JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as { params: [string[]] }
    return Promise.resolve(
      jsonResponse({ result: { value: params[0].map(() => ({ data: { parsed: { type: 'mint', info: {} } } })) } }),
    )
  }
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

export function requestUrl(input: Parameters<Fetch>[0]): URL {
  return input instanceof URL
    ? input
    : new URL(typeof input === 'string' ? input : input instanceof Request ? input.url : '')
}

export function routesWith(fetchImpl: Fetch, config: Config = { ...testConfig, demo: false }) {
  const { balances, market } = createPortfolioDeps(
    config,
    createCoingeckoMarket(config, withChainReads(fetchImpl)),
    fetchImpl,
  )
  return portfolioRoutes({ market, portfolios: createPortfolioService(config, balances, market) })
}
