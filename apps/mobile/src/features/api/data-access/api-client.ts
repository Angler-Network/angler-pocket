import {
  afterHoursFeedSchema,
  alertsSchema,
  apiErrorSchema,
  earningsEventsSchema,
  healthSchema,
  newsFeedSchema,
  ohlcvCandleSchema,
  portfolioSchema,
  swapResponseSchema,
  type AfterHoursFeed,
  type Alerts,
  type EarningsEvents,
  type Health,
  type NewsFeed,
  type OhlcvCandle,
  type OhlcvTimeframe,
  type Portfolio,
  type SwapRequest,
  type SwapResponse,
} from '@angler-pocket/shared'
import { z } from 'zod'

export type ApiError =
  | { kind: 'network' }
  | { kind: 'invalid_wallet' }
  | { kind: 'upstream_unavailable' }
  | { kind: 'invalid_swap' }
  | { kind: 'no_route' }
  | { kind: 'unsupported_token' }
  | { kind: 'busy' }
  | { kind: 'price_impact_too_high' }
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

/** A bad address stays bad; every other failure may be a passing outage. */
function isRetryable(error: ApiError): boolean {
  return error.kind !== 'invalid_wallet'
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

function toApiError(status: number, body: unknown): ApiError {
  const code = apiErrorSchema.safeParse(body)
  if (code.success && code.data.error === 'invalid_wallet') return { kind: 'invalid_wallet' }
  if (code.success && code.data.error === 'upstream_unavailable') return { kind: 'upstream_unavailable' }
  if (code.success && code.data.error === 'no_route') return { kind: 'no_route' }
  if (code.success && code.data.error === 'unsupported_mint') return { kind: 'unsupported_token' }
  if (code.success && (code.data.error === 'busy' || code.data.error === 'rate_limited')) return { kind: 'busy' }
  if (code.success && code.data.error === 'price_impact_too_high') return { kind: 'price_impact_too_high' }
  // The backend names a mint it cannot read the same as a bad amount: both are a request the user can change.
  if (code.success && (code.data.error === 'invalid_swap' || code.data.error === 'unknown_mint')) {
    return { kind: 'invalid_swap' }
  }
  return { kind: 'http', status }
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
      return failure({ kind: 'network' })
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
    getEarningsEvents: (tickers: readonly string[]): Promise<ApiResult<EarningsEvents>> =>
      get(`/earnings-events?tickers=${tickers.map(encodeURIComponent).join(',')}`, earningsEventsSchema),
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

export type ApiClient = ReturnType<typeof createApiClient>
