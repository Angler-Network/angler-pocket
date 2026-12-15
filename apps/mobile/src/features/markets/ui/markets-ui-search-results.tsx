import type { StockHit } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/ui/data/card'
import { StateFrame } from '@/components/ui/feedback/state-frame'
import { LoadingState } from '@/components/ui/feedback/loading-state'
import { Text } from '@/components/ui/text'
import type { ApiError } from '@/platform/api/api-client'
import { ApiUiError } from '@/components/api/api-ui-error'
import { MarketsUiMissingRow } from '@/features/markets/ui/row/markets-ui-missing-row'
import { MarketsUiRow } from '@/features/markets/ui/row/markets-ui-row'
import type { BoardRow } from '@/features/markets/util/board/market-board'
import type { MarketPhase } from '@/features/after-hours/util/phase/market-phase'

type MarketsUiSearchResultsProps = {
  /** What was typed, trimmed; empty for none. */
  query: string
  hits: readonly StockHit[]
  isSearching: boolean
  error: ApiError | null
  onRetry: () => void
  phase: MarketPhase
  /** The board: a hit that is on it shows its price and its move. */
  rows: readonly BoardRow[]
  followed: readonly string[]
  onOpen: (ticker: string) => void
  onToggleFollow: (ticker: string) => void
}

function Note({ children }: { children: string }) {
  return <Text className="px-4 py-6 text-center text-label text-app-muted">{children}</Text>
}

/** The stocks that match the query, each with a Follow star; one with no reliable price can be followed but not opened. */
export function MarketsUiSearchResults({
  error,
  followed,
  hits,
  isSearching,
  onOpen,
  onRetry,
  onToggleFollow,
  phase,
  query,
  rows,
}: MarketsUiSearchResultsProps) {
  if (query === '') return <Note>Search by ticker or company, for example AAPL or Tesla.</Note>
  if (hits.length === 0) {
    if (isSearching) {
      return (
        <View className="px-4 pt-2">
          <LoadingState label="Searching" />
        </View>
      )
    }
    if (error !== null) {
      return (
        <View className="px-4 pt-2">
          <ApiUiError error={error} onRetry={onRetry} subject="Search results" />
        </View>
      )
    }
    return (
      <Card className="mx-4 mt-2">
        <StateFrame
          framed={false}
          description={`Nothing matches “${query}”. Try a ticker such as AAPL, or a company name.`}
          icon="search"
          title="No stock found"
        />
      </Card>
    )
  }

  return (
    <View testID="search-results">
      {hits.map((hit) => {
        const row = hit.onBoard ? rows.find((candidate) => candidate.ticker === hit.ticker) : undefined
        const isFollowed = followed.includes(hit.ticker)
        if (row === undefined) {
          return (
            <MarketsUiMissingRow
              company={hit.company}
              isFollowed={isFollowed}
              key={hit.ticker}
              logoUrl={hit.logoUrl}
              note={hit.onBoard ? 'Price is loading' : undefined}
              onToggle={onToggleFollow}
              ticker={hit.ticker}
            />
          )
        }
        return (
          <MarketsUiRow
            key={hit.ticker}
            onPress={onOpen}
            phase={phase}
            row={row}
            star={{ isFollowed, onToggle: onToggleFollow }}
          />
        )
      })}
    </View>
  )
}
