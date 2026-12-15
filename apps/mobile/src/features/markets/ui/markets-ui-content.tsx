import { View } from 'react-native'

import { Card } from '@/components/ui/data/card'
import { StateFrame } from '@/components/ui/feedback/state-frame'
import type { ApiError } from '@/platform/api/api-client'
import { ApiUiError } from '@/components/api/api-ui-error'
import { ApiUiStaleNote } from '@/components/api/api-ui-stale-note'
import { MarketsUiFollowing } from '@/features/markets/ui/markets-ui-following'
import { MarketsUiMovers } from '@/features/markets/ui/markets-ui-movers'
import { MarketsUiNews } from '@/features/markets/ui/markets-ui-news'
import type { Segment } from '@/features/markets/ui/header/markets-ui-segments'
import { MarketsUiSkeleton } from '@/features/markets/ui/markets-ui-skeleton'
import type { BoardRow, FollowingList, NewsSections } from '@/features/markets/util/board/market-board'
import type { MarketPhase } from '@/features/after-hours/util/phase/market-phase'

type MarketsUiContentProps = {
  segment: Segment
  /** False until the rows are there. */
  loaded: boolean
  /** False until the feed has answered: the board can be there first, from storage. */
  newsLoaded: boolean
  error: ApiError | null
  phase: MarketPhase
  rows: readonly BoardRow[]
  /** Above the Movers list: what its order or its moves are measured from. */
  moversLabel: string | null
  news: NewsSections
  following: FollowingList
  suggestions: readonly BoardRow[]
  followed: readonly string[]
  /** Epoch ms for the ages. */
  now: number
  onRetry: () => void
  /** Opens the screen of a stock, by its ticker. */
  onOpenStock: (ticker: string) => void
  /** Opens the screen of a story, by its id. */
  onOpenStory: (id: string) => void
  onToggleFollow: (ticker: string) => void
}

export function MarketsUiContent({
  error,
  followed,
  following,
  loaded,
  news,
  newsLoaded,
  now,
  onOpenStock,
  onOpenStory,
  onRetry,
  onToggleFollow,
  moversLabel,
  phase,
  rows,
  segment,
  suggestions,
}: MarketsUiContentProps) {
  if (!loaded) {
    return error === null ? (
      <MarketsUiSkeleton />
    ) : (
      <View className="px-4 pt-2">
        <ApiUiError error={error} onRetry={onRetry} subject="Stocks" />
      </View>
    )
  }
  if (rows.length === 0 && newsLoaded && news.recent.length === 0 && news.earlier.length === 0) {
    return (
      <Card className="mx-4">
        <StateFrame
          framed={false}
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
        <MarketsUiMovers
          label={moversLabel}
          onOpen={onOpenStock}
          onToggleFollow={onToggleFollow}
          phase={phase}
          rows={rows}
        />
      ) : null}
      {segment === 'news' && !newsLoaded ? (
        error === null ? (
          <MarketsUiSkeleton />
        ) : (
          <View className="px-4 pt-2">
            <ApiUiError error={error} onRetry={onRetry} subject="News" />
          </View>
        )
      ) : null}
      {segment === 'news' && newsLoaded ? (
        <MarketsUiNews {...news} now={now} onOpen={onOpenStory} phase={phase} />
      ) : null}
      {segment === 'following' ? (
        <MarketsUiFollowing
          followed={followed}
          onOpen={onOpenStock}
          onToggleFollow={onToggleFollow}
          phase={phase}
          list={following}
          suggestions={suggestions}
        />
      ) : null}
    </>
  )
}
