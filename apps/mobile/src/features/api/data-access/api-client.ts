import {
  afterHoursFeedSchema,
  alertsSchema,
  apiErrorSchema,
  boardSchema,
  earningsEventsSchema,
  firstPublicationSchema,
  healthSchema,
  insufficientFundsBodySchema,
  newsFeedSchema,
  ohlcvCandleSchema,
  portfolioSchema,
  smartWalletsSchema,
  stockSearchSchema,
  nextOpenSchema,
  stockVenuesResponseSchema,
  stockVersionsSchema,
  swapResponseSchema,
  versionComparisonSchema,
  walletActivitySchema,
  type AfterHoursFeed,
  type Alerts,
  type Board,
  type EarningsEvents,
  type FirstPublication,
  type Health,
  type NewsFeed,
  type NextOpen,
  type OhlcvCandle,
  type OhlcvTimeframe,
  type Portfolio,
  type StockSearch,
  type StockVenuesResponse,
  type StockVersions,
  type VersionComparison,
  type SwapQuote,
  type SwapRequest,
  type SwapResponse,
  type SmartWallets,
  type WalletActivity,
} from '@angler-pocket/shared'
import { z } from 'zod'

export type ApiError =
  | { kind: 'network' }
  /** No answer within the timeout: the server is down or unreachable, so asking again would only double the wait. */
  | { kind: 'timeout' }
  | { kind: 'invalid_wallet' }
  | { kind: 'upstream_unavailable' }
  | { kind: 'invalid_swap' }
  | { kind: 'no_route' }
  | { kind: 'unsupported_token' }
  /** The swap route's own cap on calls to the router. */
  | { kind: 'busy' }
  /** The rate limit of the backend, on any route. */
  | { kind: 'rate_limited' }
  | { kind: 'price_impact_too_high' }
  /** The quote of the router comes with it when the backend sent one, so the app can show what the swap would cost. */
  | { kind: 'insufficient_funds'; quote?: SwapQuote }
  | { kind: 'insufficient_sol' }
  | { kind: 'route_refused' }
  | { kind: 'invalid_response' }
  | { kind: 'http'; status: number }

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError }

export class ApiFailure extends Error {
  constructor(readonly error: ApiError) {
    super(`API request failed: ${error.kind}`)
    this.name = 'ApiFailure'
  }
}

/** For callers that want the error thrown, as TanStack Query does: it keeps the last good data across a failed refetch. */
export function unwrap<T>(result: ApiResult<T>): T {
  if (!result.ok) throw new ApiFailure(result.error)
  return result.data
}

/**
 * A bad address stays bad, and a server that let a request time out is not asked again: a retry would keep the loading
 * state up for a second timeout. Every other failure may be a passing outage.
 */
function isRetryable(error: ApiError): boolean {
  return error.kind !== 'invalid_wallet' && error.kind !== 'timeout'
}

/** Only a typed API failure can pass; any other error (a missing queryFn, a bug) is final, so it is not retried. */
export function isRetryableFailure(failure: unknown): boolean {
  return failure instanceof ApiFailure && isRetryable(failure.error)
}

type Fetch = (url: string, init?: RequestInit) => Promise<Response>

type ApiClientOptions = {
  baseUrl: string
  timeoutMs: number
  fetchImpl?: Fetch
}

const failure = (error: ApiError): ApiResult<never> => ({ ok: false, error })

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

// The code of the backend and the kind that the app shows for it. A mint that the backend cannot read is the same to the user
// as a bad amount: both are a request that they can change.
const ERROR_KINDS: Record<string, Exclude<ApiError['kind'], 'http'>> = {
  invalid_wallet: 'invalid_wallet',
  upstream_unavailable: 'upstream_unavailable',
  no_route: 'no_route',
  unsupported_mint: 'unsupported_token',
  busy: 'busy',
  rate_limited: 'rate_limited',
  price_impact_too_high: 'price_impact_too_high',
  insufficient_funds: 'insufficient_funds',
  insufficient_sol: 'insufficient_sol',
  route_refused: 'route_refused',
  invalid_swap: 'invalid_swap',
  unknown_mint: 'invalid_swap',
}

function toApiError(status: number, body: unknown): ApiError {
  const code = apiErrorSchema.safeParse(body)
  const kind = code.success ? ERROR_KINDS[code.data.error] : undefined
  if (kind === undefined) return { kind: 'http', status }
  if (kind === 'insufficient_funds') {
    const refusal = insufficientFundsBodySchema.safeParse(body)
    return refusal.success && refusal.data.quote !== undefined ? { kind, quote: refusal.data.quote } : { kind }
  }
  return { kind }
}

export function createApiClient({ baseUrl, timeoutMs, fetchImpl = fetch }: ApiClientOptions) {
  async function send<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<ApiResult<T>> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const response = await fetchImpl(`${baseUrl}${path}`, { ...init, signal: controller.signal })
      const body = await readJson(response)
      if (!response.ok) return failure(toApiError(response.status, body))
      const parsed = schema.safeParse(body)
      return parsed.success ? { ok: true, data: parsed.data } : failure({ kind: 'invalid_response' })
    } catch {
      return failure({ kind: controller.signal.aborted ? 'timeout' : 'network' })
    } finally {
      clearTimeout(timer)
    }
  }

  const get = <T>(path: string, schema: z.ZodType<T>) => send(path, schema)

  return {
    getHealth: (): Promise<ApiResult<Health>> => get('/health', healthSchema),
    getPortfolio: (wallet: string): Promise<ApiResult<Portfolio>> =>
      get(`/portfolio/${encodeURIComponent(wallet)}`, portfolioSchema),
    getOhlcv: (mint: string, timeframe: OhlcvTimeframe): Promise<ApiResult<OhlcvCandle[]>> =>
      get(`/tokens/${encodeURIComponent(mint)}/ohlcv?timeframe=${timeframe}`, z.array(ohlcvCandleSchema)),
    getAlerts: (wallet: string, since: Date): Promise<ApiResult<Alerts>> =>
      get(
        `/alerts?wallet=${encodeURIComponent(wallet)}&since=${encodeURIComponent(since.toISOString())}`,
        alertsSchema,
      ),
    getTokenNews: (mint: string): Promise<ApiResult<NewsFeed>> =>
      get(`/tokens/${encodeURIComponent(mint)}/news`, newsFeedSchema),
    getAfterHours: (): Promise<ApiResult<AfterHoursFeed>> => get('/after-hours', afterHoursFeedSchema),
    getBoard: (): Promise<ApiResult<Board>> => get('/after-hours/board', boardSchema),
    searchStocks: (query: string): Promise<ApiResult<StockSearch>> =>
      get(`/stocks/search?q=${encodeURIComponent(query)}`, stockSearchSchema),
    getFirstPublication: (link: string): Promise<ApiResult<FirstPublication>> =>
      get(`/news/first-publication?url=${encodeURIComponent(link)}`, firstPublicationSchema),
    getStockVenues: (ticker: string): Promise<ApiResult<StockVenuesResponse>> =>
      get(`/stocks/${encodeURIComponent(ticker)}/venues`, stockVenuesResponseSchema),
    getStockVersions: (ticker: string): Promise<ApiResult<StockVersions>> =>
      get(`/stocks/${encodeURIComponent(ticker)}/versions`, stockVersionsSchema),
    getStockComparison: (ticker: string, since: string): Promise<ApiResult<VersionComparison>> =>
      get(
        `/stocks/${encodeURIComponent(ticker)}/comparison?since=${encodeURIComponent(since)}`,
        versionComparisonSchema,
      ),
    getNextOpen: (ticker: string): Promise<ApiResult<NextOpen>> =>
      get(`/stocks/${encodeURIComponent(ticker)}/next-open`, nextOpenSchema),
    getEarningsEvents: (tickers: readonly string[]): Promise<ApiResult<EarningsEvents>> =>
      get(`/earnings-events?tickers=${tickers.map(encodeURIComponent).join(',')}`, earningsEventsSchema),
    getSmartWallets: (): Promise<ApiResult<SmartWallets>> => get('/smart-wallets', smartWalletsSchema),
    getWalletActivity: (wallets: readonly string[], since: Date): Promise<ApiResult<WalletActivity>> =>
      get(
        `/smart-wallets/activity?wallets=${wallets.map(encodeURIComponent).join(',')}&since=${encodeURIComponent(since.toISOString())}`,
        walletActivitySchema,
      ),
    postSwap: (request: SwapRequest): Promise<ApiResult<SwapResponse>> =>
      send('/swap', swapResponseSchema, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(request),
      }),
    getNews: (mints: readonly string[], limit: number): Promise<ApiResult<NewsFeed>> =>
      get(`/news?mints=${mints.map(encodeURIComponent).join(',')}&limit=${limit}`, newsFeedSchema),
  }
}
