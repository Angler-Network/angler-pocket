import { useQuery, type UseQueryOptions } from '@tanstack/react-query'

import { QUERY_RETRIES } from '@/config'
import { isRetryableFailure, type ApiFailure } from './api-client'

/** The retry rule of the API queries: a passing outage is tried again a few times, a final failure is not. */
export function retryApiQuery(failureCount: number, failure: Error): boolean {
  return failureCount < QUERY_RETRIES && isRetryableFailure(failure)
}

/** `useQuery` for a read of our API: the failure is an `ApiFailure` and the retry rule is the one above, unless `retry` says otherwise. */
export function useApiQuery<Data>(options: UseQueryOptions<Data, ApiFailure>) {
  return useQuery<Data, ApiFailure>({ retry: retryApiQuery, ...options })
}
