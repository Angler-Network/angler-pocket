import { PORTFOLIO_QUERY_RETRIES } from '@/config'
import { type ApiFailure, isRetryable } from '@/features/api/data-access/api-client'

export const NOT_FOUND = 404

/** A token the backend does not know stays unknown; every other failure may be a passing outage. */
export function retryTokenQuery(failureCount: number, failure: ApiFailure): boolean {
  const notFound = failure.error.kind === 'http' && failure.error.status === NOT_FOUND
  return failureCount < PORTFOLIO_QUERY_RETRIES && !notFound && isRetryable(failure.error)
}
