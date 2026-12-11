import { View } from 'react-native'

import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import type { ApiError } from '@/features/api/data-access/api-client'
import { ApiUiError } from '@/features/api/ui/api-ui-error'
import { ApiUiStaleNote } from '@/features/api/ui/api-ui-stale-note'
import { MarketsUiFollowing } from '@/features/markets/ui/markets-ui-following'
import { MarketsUiMovers } from '@/features/markets/ui/markets-ui-movers'
import { MarketsUiNews } from '@/features/markets/ui/markets-ui-news'
import type { Segment } from '@/features/markets/ui/markets-ui-segments'
import { MarketsUiSkeleton } from '@/features/markets/ui/markets-ui-skeleton'
import type { BoardRow, NewsSections } from '@/features/markets/util/market-board'

type MarketsUiContentProps = {
  segment: Segment
  /** False until the feed has answered. */
  loaded: boolean
  error: ApiError | null
  rows: readonly BoardRow[]
  sinceLabel: string | null
  news: NewsSections
  followingRows: readonly BoardRow[]
  suggestions: readonly BoardRow[]
  followed: readonly string[]
  /** Epoch ms for the ages. */
  now: number
  onRetry: () => void
  onOpen: (id: string) => void
  onToggleFollow: (ticker: string) => void
}

export function MarketsUiContent({
  error,
  followed,
  followingRows,
  loaded,
  news,
  now,
  onOpen,
  onRetry,
  onToggleFollow,
  rows,
  segment,
  sinceLabel,
  suggestions,
}: MarketsUiContentProps) {
  if (!loaded) {
    return error === null ? (
      <MarketsUiSkeleton />
    ) : (
      <View className="px-4 pt-2">
        <ApiUiError error={error} onRetry={onRetry} />
      </View>
    )
  }
  if (rows.length === 0 && news.recent.length === 0 && news.earlier.length === 0) {
    return (
      <Card className="mx-4">
        <EmptyState
          description="No news about a stock with a token on Solana right now. Check again later."
          icon="moon-outline"
          title="Nothing after hours"
        />
      </Card>
    )
  }

  return (
    <>
      {error === null ? null : (
        <View className="px-3 pb-2">
          <ApiUiStaleNote />
        </View>
      )}
      {segment === 'movers' ? (
        <MarketsUiMovers onOpen={onOpen} onToggleFollow={onToggleFollow} rows={rows} sinceLabel={sinceLabel} />
      ) : null}
      {segment === 'news' ? <MarketsUiNews {...news} now={now} onOpen={onOpen} /> : null}
      {segment === 'following' ? (
        <MarketsUiFollowing
          followed={followed}
          onOpen={onOpen}
          onToggleFollow={onToggleFollow}
          rows={followingRows}
          suggestions={suggestions}
        />
      ) : null}
    </>
  )
}
