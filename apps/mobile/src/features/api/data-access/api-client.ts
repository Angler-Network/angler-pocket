import {
  afterHoursFeedSchema,
  alertsSchema,
  apiErrorSchema,
  healthSchema,
  newsFeedSchema,
  ohlcvCandleSchema,
  portfolioSchema,
  type AfterHoursFeed,
  type Alerts,
  type Health,
  type NewsFeed,
  type OhlcvCandle,
  type OhlcvTimeframe,
  type Portfolio,
} from '@angler-pocket/shared'
import { z } from 'zod'

export type ApiError =
  | { kind: 'network' }
  | { kind: 'invalid_wallet' }
  | { kind: 'upstream_unavailable' }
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
  return { kind: 'http', status }
}

export function createApiClient({ baseUrl, timeoutMs, fetchImpl = fetch }: ApiClientOptions) {
  async function get<T>(path: string, schema: z.ZodType<T>): Promise<ApiResult<T>> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const response = await fetchImpl(`${baseUrl}${path}`, { signal: controller.signal })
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
    getNews: (mints: readonly string[], limit: number): Promise<ApiResult<NewsFeed>> =>
      get(`/news?mints=${mints.map(encodeURIComponent).join(',')}&limit=${limit}`, newsFeedSchema),
  }
}

export type ApiClient = ReturnType<typeof createApiClient>
