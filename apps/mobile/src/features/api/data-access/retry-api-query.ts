import { QUERY_RETRIES } from '@/config'
import { isRetryableFailure } from './api-client'

/** The retry rule of the API queries: a passing outage is tried again a few times, a final failure is not. */
export function retryApiQuery(failureCount: number, failure: Error): boolean {
  return failureCount < QUERY_RETRIES && isRetryableFailure(failure)
}
