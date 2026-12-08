import { QUERY_RETRIES } from '@/config'
import { ApiFailure, isRetryableFailure } from '@/features/api/data-access/api-client'

export const NOT_FOUND = 404

export function isNotFound(failure: unknown): boolean {
  return failure instanceof ApiFailure && failure.error.kind === 'http' && failure.error.status === NOT_FOUND
}

/** A token the backend does not know stays unknown; every other failure may be a passing outage. */
export function retryTokenQuery(failureCount: number, failure: Error): boolean {
  return failureCount < QUERY_RETRIES && !isNotFound(failure) && isRetryableFailure(failure)
}
