import { LoadingState } from '@/components/ui/feedback/loading-state'
import type { ApiError } from '@/platform/api/api-client'

import { ApiUiError } from './api-ui-error'

type ApiUiPendingProps = {
  /** The failure of the query, or null while it is still loading. */
  error: ApiError | null
  /** What is loading, for a screen reader: "Loading news". */
  label: string
  /** The shape of the screen that is coming; see `LoadingState`. */
  layout?: 'rows' | 'chart'
  /** What did not load, for the error title: "News". */
  subject: string
  onRetry: () => void
}

/** What a screen shows while its query has no data yet: the shape of the screen, or the failure with a retry. */
export function ApiUiPending({ error, label, layout, onRetry, subject }: ApiUiPendingProps) {
  return error === null ? (
    <LoadingState label={label} layout={layout} />
  ) : (
    <ApiUiError error={error} onRetry={onRetry} subject={subject} />
  )
}
