import { createCoingeckoMarket } from '../src/coingecko'
import { loadConfig, type Config } from '../src/core/config'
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

// The defaults of the config, with only what the tests need to differ: fake hosts, short caches, no rate limit.
export const testConfig: Config = loadConfig({
  PORT: '8787',
  COINGECKO_BASE_URL: 'https://coingecko.test/api/v3',
  COINGECKO_PLAN: 'demo',
  COINGECKO_API_KEY: 'test-key',
  COINGECKO_USAGE_LOG_SECONDS: '0',
  ANGLER_BASE_URL: 'https://angler.test',
  SOLANA_RPC_URL: 'https://rpc.test',
  RPC_TIMEOUT_MS: '1000',
  CACHE_TTL_SECONDS: '60',
  UPSTREAM_TIMEOUT_MS: '1000',
  PORTFOLIO_MAX_TOKENS: '100',
  SEC_USER_AGENT: 'AnglerPocketTest test@example.test',
  SEC_TICKERS_TTL_SECONDS: '3600',
  SEC_REQUEST_GAP_MS: '0',
  GAP_LOG_URL: 'https://gap-log.test',
  AFTER_HOURS_NEWS_LIMIT: '50',
  AFTER_HOURS_MAX_PAGES: '5',
  AFTER_HOURS_DEGRADED_TTL_SECONDS: '5',
  AFTER_HOURS_CACHE_TTL_SECONDS: '60',
  TICKER_MAP_TTL_SECONDS: '600',
  STABLECOIN_TTL_SECONDS: '600',
  NATIVE_COIN_POOL_TTL_SECONDS: '600',
  LANDING_HOST: 'pocket.example.test',
  LANDING_RELEASE_API_URL: 'https://api.example.test/releases/latest',
  LANDING_REPO_URL: 'https://github.example.test/pocket',
  LANDING_API_URL: 'https://api.pocket.example.test',
  LANDING_RELEASE_TTL_SECONDS: '600',
  LANDING_MARQUEE_STOCKS: '3',
  LANDING_ALERT_CARDS: '2',
  LANDING_ALERT_SKIP_PATTERNS: String.raw`\bcan jump\b,\bforecasts?\b`,
  LANDING_MARKET_TIMEOUT_MS: '50',
  LANDING_REPO_API_URL: 'https://api.example.test/repos/pocket',
  LANDING_YOUTUBE_EMBED_URL: 'https://youtube.example.test/embed/',
  LANDING_VIMEO_EMBED_URL: 'https://vimeo.example.test/video/',
  LANDING_ANGLER_URL: 'https://angler.example.test',
  LANDING_COINGECKO_URL: 'https://coingecko.example.test',
  LANDING_PLATE_ROWS: '3',
  NEWS_MAX_MINTS: '5',
  FIRST_PUBLICATION_MAX_PAGES: '10',
  MOVERS_BASE_URL: 'https://movers.test',
  WALLET_ACTIVITY_CACHE_SECONDS: '0',
  RATE_LIMIT_MAX_REQUESTS: '1000',
  RATE_LIMIT_RPC_MAX_REQUESTS: '1000',
  RATE_LIMIT_SWAP_MAX_REQUESTS: '1000',
  RATE_LIMIT_MAX_CLIENTS: '100',
  JUPITER_BASE_URL: 'https://jupiter.test/swap/v2',
  SWAP_MINT_CACHE_SIZE: '10',
  JUPITER_MAX_CALLS_PER_MINUTE: '100',
})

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
