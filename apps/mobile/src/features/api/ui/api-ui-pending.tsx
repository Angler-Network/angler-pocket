import { LoadingState } from '@/components/loading-state'
import type { ApiError } from '@/features/api/data-access/api-client'

import { ApiUiError } from './api-ui-error'

type ApiUiPendingProps = {
  /** The failure of the query, or null while it is still loading. */
  error: ApiError | null
  label: string
  onRetry: () => void
}

/** What a screen shows while its query has no data yet: the loading state, or the failure with a retry. */
export function ApiUiPending({ error, label, onRetry }: ApiUiPendingProps) {
  return error === null ? <LoadingState label={label} /> : <ApiUiError error={error} onRetry={onRetry} />
}
