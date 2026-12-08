import type { Holding, NewsItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { LoadingState } from '@/components/loading-state'
import type { ApiError } from '@/features/api/data-access/api-client'
import { ApiUiError } from '@/features/api/ui/api-ui-error'
import { ApiUiStaleNote } from '@/features/api/ui/api-ui-stale-note'
import { NewsUiFilterChips } from '@/features/news/ui/news-ui-filter-chips'
import { NewsUiList } from '@/features/news/ui/news-ui-list'
import type { NewsToken } from '@/features/news/util/news-shaping'

type NewsUiContentProps = {
  /** undefined until the portfolio has loaded. */
  holdings: readonly Holding[] | undefined
  chips: readonly NewsToken[]
  /** Mint of the chosen token, or null for all. */
  selectedMint: string | null
  symbols: ReadonlyMap<string, string>
  onSelect: (mint: string | null) => void
  /** Newest first; undefined until the chosen feed has loaded. */
  items: readonly NewsItem[] | undefined
  error: ApiError | null
  /** Epoch ms for the ages. */
  now: number
  onRetry: () => void
}

export function NewsUiContent({
  chips,
  error,
  holdings,
  items,
  now,
  onRetry,
  onSelect,
  selectedMint,
  symbols,
}: NewsUiContentProps) {
  if (holdings === undefined) {
    return error === null ? <LoadingState label="Loading news" /> : <ApiUiError error={error} onRetry={onRetry} />
  }
  if (holdings.length === 0) {
    return (
      <Card>
        <EmptyState
          description="This wallet holds no tokens we can follow yet."
          icon="newspaper-outline"
          title="Nothing to follow"
        />
      </Card>
    )
  }

  const selected = chips.find((chip) => chip.mint === selectedMint) ?? null

  return (
    <View className="gap-4">
      {error !== null && items !== undefined ? <ApiUiStaleNote /> : null}
      <NewsUiFilterChips onSelect={onSelect} selected={selectedMint} tokens={chips} />
      {items === undefined ? (
        error === null ? (
          <LoadingState label="Loading news" />
        ) : (
          <ApiUiError error={error} onRetry={onRetry} />
        )
      ) : (
        <NewsUiList filterSymbol={selected?.symbol ?? null} items={items} now={now} symbols={symbols} />
      )}
    </View>
  )
}
