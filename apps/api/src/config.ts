import { solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

import { SEC_HOSTS } from './core/sec-hosts'
import { MAX_COMPUTE_UNITS } from './core/compute-ceiling'

const MAX_PORT = 65_535
const MAX_IMPORTANCE = 100
// The moves of the After Hours feed come from 7 days of hourly candles.
const MAX_WINDOW_HOURS = 168
const MS_PER_SECOND = 1000
const MS_PER_DAY = 86_400_000
const MAX_NEWS_AGE_DAYS = 3650
const MAX_BPS = 10_000
const MICRO_LAMPORTS_PER_LAMPORT = 1_000_000
// The most signatures that getSignaturesForAddress returns in one call.
const MAX_SIGNATURES_PER_CALL = 1000
// Circle's USDC on Solana mainnet: the token a stock is bought and sold for.
const DEFAULT_QUOTE_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
// Headlines that forecast or list instead of reporting: "can jump 84% by December 2027", "could", "top 5".
const DEFAULT_ALERT_SKIP_PATTERNS = [
  String.raw`\bcan (?:jump|soar|surge|rise|double)\b`,
  String.raw`\bcould\b`,
  String.raw`\bforecasts?\b`,
  String.raw`\bprice predictions?\b`,
  String.raw`\btop \d+\b`,
  String.raw`\d+(?:\.\d+)?%.*\bby\b.*\b(?:19|20)\d\d\b`,
].join(',')

const COINGECKO_KEY_HEADERS = {
  demo: 'x-cg-demo-api-key',
  pro: 'x-cg-pro-api-key',
} as const

const PRO_HOST_PREFIX = 'pro-api.'

const blankToUndefined = (value: unknown) => (typeof value === 'string' && value.trim() === '' ? undefined : value)

const optionalSecret = z.preprocess(blankToUndefined, z.string().trim().optional())

const envSchema = z
  .object({
    PORT: z
      .string()
      .regex(/^\d+$/, 'decimal digits only')
      .transform(Number)
      .pipe(z.number().int().min(1).max(MAX_PORT)),
    COINGECKO_BASE_URL: z.httpUrl(),
    COINGECKO_PLAN: z.enum(['demo', 'pro']),
    COINGECKO_API_KEY: optionalSecret,
    COINGECKO_USAGE_LOG_SECONDS: z.coerce.number().int().nonnegative().default(60),
    ANGLER_BASE_URL: z.httpUrl(),
    ANGLER_API_KEY: optionalSecret,
    SOLANA_RPC_URL: z.httpUrl(),
    RPC_TIMEOUT_MS: z.coerce.number().int().positive(),
    CACHE_TTL_SECONDS: z.coerce.number().int().positive(),
    MINT_MULTIPLIER_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    MINT_MULTIPLIER_STALE_SECONDS: z.coerce.number().int().positive().default(86_400),
    UPSTREAM_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
    PORTFOLIO_MIN_VALUE_USD: z.coerce.number().nonnegative().default(1),
    PORTFOLIO_MIN_LIQUIDITY_USD: z.coerce.number().nonnegative().default(1000),
    PORTFOLIO_MAX_TOKENS: z.coerce.number().int().positive().default(150),
    RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().positive().default(60),
    RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(120),
    RATE_LIMIT_RPC_MAX_REQUESTS: z.coerce.number().int().positive().default(30),
    RATE_LIMIT_MAX_CLIENTS: z.coerce.number().int().positive().default(10_000),
    RATE_LIMIT_PROXY_HOPS: z.coerce.number().int().nonnegative().default(0),
    SEC_BASE_URL: z.httpUrl().default('https://www.sec.gov'),
    SEC_USER_AGENT: optionalSecret,
    // The address that the API is reached at, for the examples of /llms.txt and the servers of /openapi.json. Unset, they
    // use the address of the request.
    PUBLIC_API_URL: z.preprocess((value) => (value === '' ? undefined : value), z.httpUrl().optional()),
    // Set by the image build (the commit it was built from); /health reports it so a deploy can be checked.
    GIT_COMMIT: z.preprocess((value) => (value === '' ? undefined : value), z.string().trim().min(1).optional()),
    SEC_DATA_BASE_URL: z.httpUrl().default('https://data.sec.gov'),
    SEC_TICKERS_TTL_SECONDS: z.coerce.number().int().positive().default(21_600),
    SEC_SUBMISSIONS_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    SEC_REQUEST_GAP_MS: z.coerce.number().int().nonnegative().default(120),
    SEC_MAX_WAIT_MS: z.coerce.number().int().positive().default(10_000),
    AFTER_HOURS_NEWS_LIMIT: z.coerce.number().int().positive().default(500),
    AFTER_HOURS_MIN_IMPORTANCE: z.coerce.number().int().min(0).max(MAX_IMPORTANCE).default(50),
    AFTER_HOURS_WINDOW_HOURS: z.coerce.number().int().positive().max(MAX_WINDOW_HOURS).default(120),
    AFTER_HOURS_MAX_PAGES: z.coerce.number().int().positive().default(10),
    AFTER_HOURS_DEGRADED_TTL_SECONDS: z.coerce.number().int().positive().default(10),
    AFTER_HOURS_SESSION_MOVE_MINUTES: z.coerce.number().int().positive().default(60),
    AFTER_HOURS_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    AFTER_HOURS_LIQUIDITY_FLOOR_USD: z.coerce.number().nonnegative().default(10_000),
    AFTER_HOURS_MAX_REFERENCE_GAP_PCT: z.coerce.number().positive().default(5),
    AFTER_HOURS_NOTE_REFERENCE_GAP_PCT: z.coerce.number().positive().default(1),
    BOARD_SPARKLINE_POINTS: z.coerce.number().int().min(2).default(30),
    BOARD_DEEP_POOL_USD: z.coerce.number().nonnegative().default(250_000),
    STOCK_SEARCH_LIMIT: z.coerce.number().int().positive().default(20),
    GAP_BUCKET_EDGES_HOURS: z
      .string()
      .default('2,8,24,48')
      .transform((value) => value.split(',').map((edge) => Number(edge.trim())))
      .pipe(z.array(z.number().positive()).min(1)),
    GAP_MIN_SAMPLES: z.coerce.number().int().positive().default(200),
    GAP_TEST_SHARE: z.coerce.number().min(0.05).max(0.5).default(0.25),
    GAP_RANGE_LOW_PCT: z.coerce.number().min(1).max(49).default(10),
    GAP_MAX_ABS_MOVE_PCT: z.coerce.number().positive().default(25),
    GAP_HISTORY_DAYS: z.coerce.number().int().positive().default(365),
    GAP_FIT_REQUEST_GAP_MS: z.coerce.number().int().nonnegative().default(150),
    GAP_GRADE_WINDOW_HOURS: z.coerce.number().positive().default(24),
    GAP_LOG_URL: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.httpUrl().default('https://raw.githubusercontent.com/Angler-Network/angler-pocket/gap-log'),
    ),
    GAP_LOG_TTL_SECONDS: z.coerce.number().int().positive().default(1800),
    GAP_LOG_LOOKBACK_DAYS: z.coerce.number().int().positive().default(90),
    TICKER_MAP_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
    STABLECOIN_CATEGORIES: z
      .string()
      .default('stablecoins')
      .transform((value) =>
        value
          .split(',')
          .map((category) => category.trim())
          .filter((category) => category !== ''),
      )
      .pipe(z.array(z.string()).min(1)),
    STABLECOIN_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
    NATIVE_COIN_MAX_POOL_GAP_PCT: z.coerce.number().positive().default(1),
    NATIVE_COIN_POOL_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
    LANDING_HOST: z.string().trim().min(1).default('pocket.angler.network'),
    LANDING_RELEASE_API_URL: z
      .url()
      .default('https://api.github.com/repos/Angler-Network/angler-pocket/releases/latest'),
    LANDING_REPO_URL: z.url().default('https://github.com/Angler-Network/angler-pocket'),
    LANDING_API_URL: z.url().default('https://pocket-api.angler.network'),
    LANDING_RELEASE_TTL_SECONDS: z.coerce.number().int().positive().default(30),
    LANDING_MARQUEE_STOCKS: z.coerce.number().int().positive().default(24),
    LANDING_ALERT_CARDS: z.coerce.number().int().positive().default(4),
    LANDING_ALERT_MIN_MOVE_PCT: z.coerce.number().nonnegative().default(1),
    LANDING_ALERT_SKIP_PATTERNS: z
      .string()
      .default(DEFAULT_ALERT_SKIP_PATTERNS)
      .transform((value, ctx) => {
        try {
          return value
            .split(',')
            .map((pattern) => pattern.trim())
            .filter((pattern) => pattern !== '')
            .map((pattern) => new RegExp(pattern, 'i'))
        } catch (error) {
          ctx.addIssue({ code: 'custom', message: `not a regular expression: ${String(error)}` })
          return z.NEVER
        }
      }),
    LANDING_MARKET_TIMEOUT_MS: z.coerce.number().int().positive().default(1000),
    LANDING_REPO_API_URL: z.url().default('https://api.github.com/repos/Angler-Network/angler-pocket'),
    LANDING_STARS_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
    LANDING_ANGLER_URL: z.url().default('https://www.angler.network'),
    LANDING_COINGECKO_URL: z.url().default('https://www.coingecko.com/en/api'),
    DEMO_VIDEO_URL: z.preprocess(blankToUndefined, z.url().optional()),
    LANDING_YOUTUBE_EMBED_URL: z.url().default('https://www.youtube-nocookie.com/embed/'),
    LANDING_VIMEO_EMBED_URL: z.url().default('https://player.vimeo.com/video/'),
    LANDING_EXCHANGE_TIME_ZONE: z.string().trim().min(1).default('America/New_York'),
    LANDING_EXCHANGE_ZONE_LABEL: z.string().trim().min(1).default('ET'),
    LANDING_QUOTE_TICKER: z.string().trim().min(1).default('NVDA'),
    LANDING_QUOTE_USDC: z.coerce.number().positive().default(10),
    LANDING_PLATE_ROWS: z.coerce.number().int().positive().default(7),
    NEWS_MAX_MINTS: z.coerce.number().int().positive().default(20),
    NEWS_MIN_ENTITY_CONFIDENCE: z.coerce.number().min(0).max(1).default(0.95),
    NEWS_LANGUAGES: z
      .string()
      .default('en')
      .transform((value) =>
        value
          .split(',')
          .map((language) => language.trim().toLowerCase())
          .filter((language) => language !== ''),
      )
      .pipe(z.array(z.string()).min(1)),
    NEWS_MAX_AGE_DAYS: z.coerce.number().positive().max(MAX_NEWS_AGE_DAYS).default(30),
    NEWS_MAX_COIN_TAGS: z.coerce.number().int().positive().default(5),
    NEWS_MAX_EQUITY_TAGS: z.coerce.number().int().positive().default(3),
    FIRST_PUBLICATION_WINDOW_HOURS: z.coerce.number().int().positive().default(48),
    FIRST_PUBLICATION_MAX_PAGES: z.coerce.number().int().positive().default(250),
    FIRST_PUBLICATION_REFRESH_SECONDS: z.coerce.number().int().positive().default(60),
    FIRST_PUBLICATION_OVERLAP_MINUTES: z.coerce.number().int().positive().default(30),
    MOVERS_BASE_URL: z.httpUrl().default('https://movers.angler.network'),
    SMART_WALLETS_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    SMART_WALLETS_MAX: z.coerce.number().int().positive().default(300),
    SMART_WALLETS_PAGE_SIZE: z.coerce.number().int().min(1).max(100).default(100),
    SMART_WALLETS_LOOKBACK_HOURS: z.coerce.number().int().positive().default(48),
    SMART_WALLET_NEWS_WINDOW_HOURS: z.coerce.number().int().positive().default(1),
    SMART_WALLET_MIN_BUY_USD: z.coerce.number().nonnegative().default(5),
    WALLET_ACTIVITY_MAX_SIGNATURES: z.coerce.number().int().positive().max(MAX_SIGNATURES_PER_CALL).default(20),
    WALLET_ACTIVITY_CACHE_SECONDS: z.coerce.number().int().nonnegative().default(10),
    WALLET_ACTIVITY_TX_CACHE_SECONDS: z.coerce.number().int().nonnegative().default(600),
    WALLET_ACTIVITY_RPC_CONCURRENCY: z.coerce.number().int().positive().default(4),
    WALLET_ACTIVITY_MAX_PENDING_CALLS: z.coerce.number().int().positive().default(500),
    ALERTS_MIN_IMPORTANCE: z.coerce.number().int().min(0).max(MAX_IMPORTANCE).default(35),
    JUPITER_BASE_URL: z.httpUrl().default('https://api.jup.ag/swap/v2'),
    JUPITER_API_KEY: optionalSecret,
    SWAP_QUOTE_MINT: solanaAddressSchema.default(DEFAULT_QUOTE_MINT),
    SWAP_SLIPPAGE_BPS: z.coerce.number().int().min(0).max(MAX_BPS).default(50),
    SWAP_MAX_PRICE_IMPACT_PCT: z.coerce.number().positive().default(5),
    SWAP_WARN_PRICE_IMPACT_PCT: z.coerce.number().positive().default(1),
    SWAP_MINT_CACHE_SIZE: z.coerce.number().int().positive().default(500),
    JUPITER_MAX_CALLS_PER_MINUTE: z.coerce.number().int().positive().default(30),
    RATE_LIMIT_SWAP_MAX_REQUESTS: z.coerce.number().int().positive().default(6),
    SWAP_QUOTE_TTL_SECONDS: z.coerce.number().int().positive().default(30),
    SWAP_MIN_PRIORITY_MICROLAMPORTS: z.coerce.number().int().positive().default(20_000),
    SWAP_MAX_PRIORITY_LAMPORTS: z.coerce.number().int().positive().default(500_000),
    DEMO_MODE: z.preprocess(blankToUndefined, z.stringbool().optional()),
  })
  .refine((env) => env.DEMO_MODE !== false || env.ANGLER_API_KEY !== undefined, {
    path: ['DEMO_MODE'],
    error: 'DEMO_MODE=false needs ANGLER_API_KEY',
  })
  // The cap on the priority fee must leave room for the floor at the biggest compute limit, or the cap and the floor disagree.
  .refine(
    (env) =>
      (env.SWAP_MIN_PRIORITY_MICROLAMPORTS * MAX_COMPUTE_UNITS) / MICRO_LAMPORTS_PER_LAMPORT <=
      env.SWAP_MAX_PRIORITY_LAMPORTS,
    {
      path: ['SWAP_MAX_PRIORITY_LAMPORTS'],
      error: 'SWAP_MAX_PRIORITY_LAMPORTS must cover SWAP_MIN_PRIORITY_MICROLAMPORTS at the compute unit ceiling',
    },
  )
  // The User-Agent of the SEC client carries a contact of ours: no host but the SEC gets it.
  .refine((env) => SEC_HOSTS.includes(new URL(env.SEC_BASE_URL).hostname), {
    path: ['SEC_BASE_URL'],
    error: 'SEC_BASE_URL must be a SEC host',
  })
  .refine((env) => isDemo(env) || env.SEC_USER_AGENT !== undefined, {
    path: ['SEC_USER_AGENT'],
    error: 'live mode needs SEC_USER_AGENT',
  })
  .refine((env) => isDemo(env) || env.COINGECKO_API_KEY !== undefined, {
    path: ['COINGECKO_API_KEY'],
    error: 'live mode needs COINGECKO_API_KEY',
  })
  .refine((env) => env.AFTER_HOURS_NOTE_REFERENCE_GAP_PCT <= env.AFTER_HOURS_MAX_REFERENCE_GAP_PCT, {
    path: ['AFTER_HOURS_NOTE_REFERENCE_GAP_PCT'],
    error: 'AFTER_HOURS_NOTE_REFERENCE_GAP_PCT must not be above AFTER_HOURS_MAX_REFERENCE_GAP_PCT',
  })
  // The pro key header is refused by the demo host and the reverse, so every call would answer 401.
  .refine(
    (env) => new URL(env.COINGECKO_BASE_URL).hostname.startsWith(PRO_HOST_PREFIX) === (env.COINGECKO_PLAN === 'pro'),
    {
      path: ['COINGECKO_PLAN'],
      error: 'COINGECKO_PLAN does not match the COINGECKO_BASE_URL host',
    },
  )

function isDemo(env: { DEMO_MODE?: boolean | undefined; ANGLER_API_KEY?: string | undefined }): boolean {
  return env.DEMO_MODE ?? env.ANGLER_API_KEY === undefined
}

export type Config = {
  port: number
  coingecko: {
    baseUrl: string
    plan: 'demo' | 'pro'
    apiKey: string | undefined
    keyHeader: string
    usageLogSeconds: number
  }
  angler: { baseUrl: string; apiKey: string | undefined }
  solanaRpcUrl: string
  rpcTimeoutMs: number
  cacheTtlSeconds: number
  /** How long the UI amount multiplier of a mint is kept before the chain is read again. */
  mintMultiplierTtlSeconds: number
  /** How long the last multiplier of a mint is served when the chain cannot be read. */
  mintMultiplierStaleSeconds: number
  upstreamTimeoutMs: number
  portfolio: { minValueUsd: number; minLiquidityUsd: number; maxTokens: number }
  sec: {
    baseUrl: string
    dataBaseUrl: string
    userAgent: string | undefined
    tickersTtlSeconds: number
    submissionsTtlSeconds: number
    requestGapMs: number
    maxWaitMs: number
  }
  afterHours: {
    newsLimit: number
    windowHours: number
    minImportance: number
    maxPages: number
    degradedTtlSeconds: number
    cacheTtlSeconds: number
    /** The moves around the opening bell are read while the exchange is open and this long after the close. */
    sessionMoveMinutes: number
    /** A stock whose top pool holds less than this has no reliable price: it is left out of the feed and the swap route. */
    liquidityFloorUsd: number
    /** A stock whose pool price is more than this percent from the Coingecko all-venue price is left out the same way. */
    maxReferenceGapPct: number
    /** A stock that is kept but whose pool price is more than this percent from the reference carries the all-venue price and a note. */
    noteReferenceGapPct: number
    /** The most prices in the sparkline of a board row. */
    boardSparklinePoints: number
    /** A board row whose top pool holds at least this (USD), with no gap note, ranks in the first group of Movers. */
    boardDeepPoolUsd: number
    /** The most results of a stock search. */
    searchLimit: number
  }
  /** The model of the next open gap (`scripts/gap-fit/fit-gap-model.ts`). */
  gap: {
    /** The hours to the open where one bucket of the model ends and the next begins; the last bucket has no end. */
    bucketEdgesHours: readonly number[]
    /** A bucket with fewer test samples than this has no estimate. */
    minSamples: number
    /** The share of the newest sessions that the model is tested on and not fitted on. */
    testShare: number
    /** The range of an estimate is this percentile and its mirror (100 minus it) of the out-of-sample errors. */
    rangeLowPct: number
    /** A session whose move since the close is larger than this is left out of the fit: a multiplier step or a bad candle. */
    maxAbsMovePct: number
    /** The fit reads this many days of candles. */
    historyDays: number
    /** The pause between two Coingecko calls of the fit. */
    fitRequestGapMs: number
    /** The price at the latest bell is read for the grade of an estimate for this long after the bell. */
    gradeWindowHours: number
    /** The raw files of the `gap-log` branch (estimates and grades), with no trailing slash. Unset: no track record. */
    logUrl: string | undefined
    logTtlSeconds: number
    /** The track record reads the opens of this many days back. */
    logLookbackDays: number
  }
  tickerMap: { ttlSeconds: number }
  stablecoins: { categories: string[]; ttlSeconds: number }
  /**
   * SOL is priced over all its markets; its candles come from the deepest pool of wrapped SOL whose price is within
   * `maxPoolGapPct` of that price. The pool is chosen again after `poolTtlSeconds`.
   */
  nativeCoin: { maxPoolGapPct: number; poolTtlSeconds: number }
  /**
   * The one-page site of the app, served by this API to requests for `host`. The download button and its QR code point to
   * `/download`, which redirects to the arm64 APK of the latest release, read from `releaseApiUrl` every `releaseTtlSeconds`.
   * The page shows the `marqueeStocks` first stocks of the board and the `alertCards` newest stories with a move, read at most `marketTimeoutMs` before the page goes without.
   * The GitHub button shows the stars of `repoApiUrl`, kept for `starsTtlSeconds`. The footer links Angler and the data
   * source in `links`, and "Watch the demo" goes to `demoVideoUrl` (a page to watch the video) when it is set; the
   * demo section then embeds it through the player URL of `embeds` for YouTube and Vimeo, and links to it for any other host. The phone plates draw the
   * `plateRows` first stocks of the board, a quote of `quoteUsdc` USDC for `quoteTicker`, and the bells on the clock of
   * `exchangeTimeZone`, named `exchangeZoneLabel`.
   */
  landing: {
    host: string
    releaseApiUrl: string
    repoUrl: string
    apiUrl: string
    releaseTtlSeconds: number
    marqueeStocks: number
    alertCards: number
    /** A story gets a card only when its token moved at least this much, in percent, since the close or the news. */
    alertMinMovePct: number
    /** Headlines that match one of these (forecasts, listicles) get no card. */
    alertSkipPatterns: RegExp[]
    marketTimeoutMs: number
    repoApiUrl: string
    starsTtlSeconds: number
    demoVideoUrl: string | undefined
    /** The player URLs that a video id is appended to. */
    embeds: { youtube: string; vimeo: string }
    links: { angler: string; coingecko: string }
    exchangeTimeZone: string
    exchangeZoneLabel: string
    quoteTicker: string
    quoteUsdc: number
    plateRows: number
  }
  news: {
    maxMints: number
    /** An item is kept for a coin or a ticker only when Angler is at least this sure that the item is about it. */
    minEntityConfidence: number
    /** ISO 639-1 codes of the languages of the news that is shown; an item in another language is left out unless it has an English title. */
    languages: string[]
    /** The news of a token goes back this far; an older story is no news about it now. */
    maxAgeMs: number
    /** An item that Angler tags with more coins than this is a roundup or a promotion: it is kept for none of them. */
    maxCoinTags: number
    /** The same for the equities (companies with a ticker) that an item is tagged with. */
    maxEquityTags: number
  }
  /** The scan of the recent news for the link that a user shares (`/news/first-publication`). */
  firstPublication: {
    /** The news of this many hours is read; a link that is in no story of this news has no match. */
    windowHours: number
    /** The most pages of 200 items that one read of the window may take. */
    maxPages: number
    /** The scan is read again after this long, from where the last one ended. */
    refreshSeconds: number
    /** A read starts this long before the end of the last one, as Angler lists an item under the time of its source. */
    overlapMinutes: number
  }
  alerts: { minImportance: number }
  /**
   * The track records of wallets before news come from the Movers API at `moversBaseUrl`, kept `ttlSeconds`. The buys of
   * the wallets that a user follows are read from the chain (`SOLANA_RPC_URL`): back `lookbackHours` at the most, at
   * most `maxSignatures` transactions of a wallet, and a wallet is read again after `cacheSeconds`.
   */
  smartWallets: {
    moversBaseUrl: string
    ttlSeconds: number
    /** The most wallets read from Movers, all pages together, and the wallets of one page. */
    maxWallets: number
    pageSize: number
    lookbackHours: number
    /** The news of a token counts for a buy when it came out within this many hours after it. */
    newsWindowHours: number
    /** A buy that cost less than this (USD) is left out. It is dust, or the rent of a new token account. */
    minBuyUsd: number
    maxSignatures: number
    cacheSeconds: number
    /** What was read from a transaction is kept this long: a finished transaction does not change. */
    txCacheSeconds: number
    /** The most RPC calls of the activity feed that run at once. */
    rpcConcurrency: number
    /** The calls running or waiting for a turn past which the feed answers busy. */
    maxPendingCalls: number
  }
  rateLimit: {
    windowMs: number
    maxRequests: number
    rpcMaxRequests: number
    swapMaxRequests: number
    maxClients: number
    proxyHops: number
  }
  swap: {
    jupiterBaseUrl: string
    jupiterApiKey: string | undefined
    quoteMint: string
    slippageBps: number
    maxPriceImpactPct: number
    warnPriceImpactPct: number
    mintCacheSize: number
    jupiterMaxCallsPerMinute: number
    quoteTtlSeconds: number
    /** Micro-lamports per compute unit: the least priority fee of a swap. */
    minPriorityMicroLamports: number
    /** The most priority fee that one swap may cost, in lamports. */
    maxPriorityLamports: number
  }
  demo: boolean
  /** The address that clients reach the API at, without a trailing slash; undefined when the request tells it. */
  publicUrl: string | undefined
  /** The commit the running image was built from, or null outside an image. */
  commit: string | null
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const parsed = envSchema.safeParse(env)
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))].join(', ')
    throw new Error(`invalid environment: ${fields}`)
  }
  const e = parsed.data
  return {
    port: e.PORT,
    coingecko: {
      baseUrl: e.COINGECKO_BASE_URL,
      plan: e.COINGECKO_PLAN,
      apiKey: e.COINGECKO_API_KEY,
      keyHeader: COINGECKO_KEY_HEADERS[e.COINGECKO_PLAN],
      usageLogSeconds: e.COINGECKO_USAGE_LOG_SECONDS,
    },
    angler: { baseUrl: e.ANGLER_BASE_URL, apiKey: e.ANGLER_API_KEY },
    solanaRpcUrl: e.SOLANA_RPC_URL,
    rpcTimeoutMs: e.RPC_TIMEOUT_MS,
    cacheTtlSeconds: e.CACHE_TTL_SECONDS,
    mintMultiplierTtlSeconds: e.MINT_MULTIPLIER_TTL_SECONDS,
    mintMultiplierStaleSeconds: e.MINT_MULTIPLIER_STALE_SECONDS,
    upstreamTimeoutMs: e.UPSTREAM_TIMEOUT_MS,
    portfolio: {
      minValueUsd: e.PORTFOLIO_MIN_VALUE_USD,
      minLiquidityUsd: e.PORTFOLIO_MIN_LIQUIDITY_USD,
      maxTokens: e.PORTFOLIO_MAX_TOKENS,
    },
    sec: {
      baseUrl: e.SEC_BASE_URL,
      dataBaseUrl: e.SEC_DATA_BASE_URL,
      userAgent: e.SEC_USER_AGENT,
      tickersTtlSeconds: e.SEC_TICKERS_TTL_SECONDS,
      submissionsTtlSeconds: e.SEC_SUBMISSIONS_TTL_SECONDS,
      requestGapMs: e.SEC_REQUEST_GAP_MS,
      maxWaitMs: e.SEC_MAX_WAIT_MS,
    },
    afterHours: {
      newsLimit: e.AFTER_HOURS_NEWS_LIMIT,
      windowHours: e.AFTER_HOURS_WINDOW_HOURS,
      minImportance: e.AFTER_HOURS_MIN_IMPORTANCE,
      maxPages: e.AFTER_HOURS_MAX_PAGES,
      degradedTtlSeconds: e.AFTER_HOURS_DEGRADED_TTL_SECONDS,
      sessionMoveMinutes: e.AFTER_HOURS_SESSION_MOVE_MINUTES,
      cacheTtlSeconds: e.AFTER_HOURS_CACHE_TTL_SECONDS,
      liquidityFloorUsd: e.AFTER_HOURS_LIQUIDITY_FLOOR_USD,
      maxReferenceGapPct: e.AFTER_HOURS_MAX_REFERENCE_GAP_PCT,
      noteReferenceGapPct: e.AFTER_HOURS_NOTE_REFERENCE_GAP_PCT,
      boardSparklinePoints: e.BOARD_SPARKLINE_POINTS,
      boardDeepPoolUsd: e.BOARD_DEEP_POOL_USD,
      searchLimit: e.STOCK_SEARCH_LIMIT,
    },
    gap: {
      bucketEdgesHours: e.GAP_BUCKET_EDGES_HOURS,
      minSamples: e.GAP_MIN_SAMPLES,
      testShare: e.GAP_TEST_SHARE,
      rangeLowPct: e.GAP_RANGE_LOW_PCT,
      maxAbsMovePct: e.GAP_MAX_ABS_MOVE_PCT,
      historyDays: e.GAP_HISTORY_DAYS,
      fitRequestGapMs: e.GAP_FIT_REQUEST_GAP_MS,
      gradeWindowHours: e.GAP_GRADE_WINDOW_HOURS,
      logUrl: e.GAP_LOG_URL.replace(/\/$/, ''),
      logTtlSeconds: e.GAP_LOG_TTL_SECONDS,
      logLookbackDays: e.GAP_LOG_LOOKBACK_DAYS,
    },
    tickerMap: { ttlSeconds: e.TICKER_MAP_TTL_SECONDS },
    stablecoins: { categories: e.STABLECOIN_CATEGORIES, ttlSeconds: e.STABLECOIN_TTL_SECONDS },
    nativeCoin: { maxPoolGapPct: e.NATIVE_COIN_MAX_POOL_GAP_PCT, poolTtlSeconds: e.NATIVE_COIN_POOL_TTL_SECONDS },
    landing: {
      host: e.LANDING_HOST.toLowerCase(),
      releaseApiUrl: e.LANDING_RELEASE_API_URL,
      repoUrl: e.LANDING_REPO_URL.replace(/\/$/, ''),
      apiUrl: e.LANDING_API_URL.replace(/\/$/, ''),
      releaseTtlSeconds: e.LANDING_RELEASE_TTL_SECONDS,
      marqueeStocks: e.LANDING_MARQUEE_STOCKS,
      alertCards: e.LANDING_ALERT_CARDS,
      alertMinMovePct: e.LANDING_ALERT_MIN_MOVE_PCT,
      alertSkipPatterns: e.LANDING_ALERT_SKIP_PATTERNS,
      marketTimeoutMs: e.LANDING_MARKET_TIMEOUT_MS,
      repoApiUrl: e.LANDING_REPO_API_URL,
      starsTtlSeconds: e.LANDING_STARS_TTL_SECONDS,
      demoVideoUrl: e.DEMO_VIDEO_URL,
      embeds: { youtube: e.LANDING_YOUTUBE_EMBED_URL, vimeo: e.LANDING_VIMEO_EMBED_URL },
      links: {
        angler: e.LANDING_ANGLER_URL,
        coingecko: e.LANDING_COINGECKO_URL,
      },
      exchangeTimeZone: e.LANDING_EXCHANGE_TIME_ZONE,
      exchangeZoneLabel: e.LANDING_EXCHANGE_ZONE_LABEL,
      quoteTicker: e.LANDING_QUOTE_TICKER,
      quoteUsdc: e.LANDING_QUOTE_USDC,
      plateRows: e.LANDING_PLATE_ROWS,
    },
    news: {
      maxMints: e.NEWS_MAX_MINTS,
      minEntityConfidence: e.NEWS_MIN_ENTITY_CONFIDENCE,
      languages: e.NEWS_LANGUAGES,
      maxAgeMs: e.NEWS_MAX_AGE_DAYS * MS_PER_DAY,
      maxCoinTags: e.NEWS_MAX_COIN_TAGS,
      maxEquityTags: e.NEWS_MAX_EQUITY_TAGS,
    },
    firstPublication: {
      windowHours: e.FIRST_PUBLICATION_WINDOW_HOURS,
      maxPages: e.FIRST_PUBLICATION_MAX_PAGES,
      refreshSeconds: e.FIRST_PUBLICATION_REFRESH_SECONDS,
      overlapMinutes: e.FIRST_PUBLICATION_OVERLAP_MINUTES,
    },
    alerts: { minImportance: e.ALERTS_MIN_IMPORTANCE },
    smartWallets: {
      moversBaseUrl: e.MOVERS_BASE_URL,
      ttlSeconds: e.SMART_WALLETS_TTL_SECONDS,
      maxWallets: e.SMART_WALLETS_MAX,
      pageSize: e.SMART_WALLETS_PAGE_SIZE,
      lookbackHours: e.SMART_WALLETS_LOOKBACK_HOURS,
      newsWindowHours: e.SMART_WALLET_NEWS_WINDOW_HOURS,
      minBuyUsd: e.SMART_WALLET_MIN_BUY_USD,
      maxSignatures: e.WALLET_ACTIVITY_MAX_SIGNATURES,
      cacheSeconds: e.WALLET_ACTIVITY_CACHE_SECONDS,
      txCacheSeconds: e.WALLET_ACTIVITY_TX_CACHE_SECONDS,
      rpcConcurrency: e.WALLET_ACTIVITY_RPC_CONCURRENCY,
      maxPendingCalls: e.WALLET_ACTIVITY_MAX_PENDING_CALLS,
    },
    rateLimit: {
      windowMs: e.RATE_LIMIT_WINDOW_SECONDS * MS_PER_SECOND,
      maxRequests: e.RATE_LIMIT_MAX_REQUESTS,
      rpcMaxRequests: e.RATE_LIMIT_RPC_MAX_REQUESTS,
      swapMaxRequests: e.RATE_LIMIT_SWAP_MAX_REQUESTS,
      maxClients: e.RATE_LIMIT_MAX_CLIENTS,
      proxyHops: e.RATE_LIMIT_PROXY_HOPS,
    },
    swap: {
      jupiterBaseUrl: e.JUPITER_BASE_URL,
      jupiterApiKey: e.JUPITER_API_KEY,
      quoteMint: e.SWAP_QUOTE_MINT,
      slippageBps: e.SWAP_SLIPPAGE_BPS,
      maxPriceImpactPct: e.SWAP_MAX_PRICE_IMPACT_PCT,
      warnPriceImpactPct: e.SWAP_WARN_PRICE_IMPACT_PCT,
      mintCacheSize: e.SWAP_MINT_CACHE_SIZE,
      jupiterMaxCallsPerMinute: e.JUPITER_MAX_CALLS_PER_MINUTE,
      quoteTtlSeconds: e.SWAP_QUOTE_TTL_SECONDS,
      minPriorityMicroLamports: e.SWAP_MIN_PRIORITY_MICROLAMPORTS,
      maxPriorityLamports: e.SWAP_MAX_PRIORITY_LAMPORTS,
    },
    demo: isDemo(e),
    publicUrl: e.PUBLIC_API_URL?.replace(/\/+$/, ''),
    commit: e.GIT_COMMIT ?? null,
  }
}
