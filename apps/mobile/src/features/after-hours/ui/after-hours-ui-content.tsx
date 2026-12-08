import type { AfterHoursItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { LoadingState } from '@/components/loading-state'
import type { ApiError } from '@/features/api/data-access/api-client'
import { ApiUiError } from '@/features/api/ui/api-ui-error'
import { ApiUiStaleNote } from '@/features/api/ui/api-ui-stale-note'
import { AfterHoursUiList } from '@/features/after-hours/ui/after-hours-ui-list'

type AfterHoursUiContentProps = {
  asOfLabel: string | null
  /** undefined until the feed has loaded. */
  items: readonly AfterHoursItem[] | undefined
  error: ApiError | null
  followed: readonly string[]
  /** Epoch ms for the ages. */
  now: number
  onRetry: () => void
  onSelect: (id: string) => void
}

export function AfterHoursUiContent({
  asOfLabel,
  error,
  followed,
  items,
  now,
  onRetry,
  onSelect,
}: AfterHoursUiContentProps) {
  if (items === undefined) {
    return error === null ? <LoadingState label="Loading news" /> : <ApiUiError error={error} onRetry={onRetry} />
  }

  return (
    <View className="gap-4">
      {error !== null ? <ApiUiStaleNote /> : null}
      <AfterHoursUiList asOfLabel={asOfLabel} followed={followed} items={items} now={now} onSelect={onSelect} />
    </View>
  )
}
