import type { Fetch } from '../../src/core/upstream'
import { RECORDER } from './config'
import { MS_PER_SECOND } from '../../src/core/time'

const HTTP_TOO_MANY_REQUESTS = 429
const HTTP_SERVER_ERROR = 500

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function isRetryableStatus(status: number): boolean {
  return status === HTTP_TOO_MANY_REQUESTS || status >= HTTP_SERVER_ERROR
}

/** The `Retry-After` seconds of the server when it sent them, else exponential backoff from the base wait. */
export function waitMs(attempt: number, retryAfter: string | null): number {
  const { baseWaitMs, maxWaitMs } = RECORDER.retry
  const seconds = retryAfter === null ? Number.NaN : Number(retryAfter)
  const wanted = seconds > 0 ? seconds * MS_PER_SECOND : baseWaitMs * 2 ** (attempt - 1)
  return Math.min(wanted, maxWaitMs)
}

/** `fetch` that tries again on a rate limit, a 5xx, a timeout or a network error, each try with its own timeout. */
export function retryingFetch(timeoutMs: number, pause: (ms: number) => Promise<unknown> = sleep): Fetch {
  return async (input, init) => {
    for (let attempt = 1; ; attempt++) {
      const last = attempt === RECORDER.retry.maxAttempts
      try {
        const response = await fetch(input, { ...init, signal: AbortSignal.timeout(timeoutMs) })
        if (last || !isRetryableStatus(response.status)) return response
        await response.body?.cancel()
        await pause(waitMs(attempt, response.headers.get('retry-after')))
      } catch (error) {
        if (last) throw error
        await pause(waitMs(attempt, null))
      }
    }
  }
}
