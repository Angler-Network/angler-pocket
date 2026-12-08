import type { Holding, NewsItem } from '@angler-pocket/shared'
import { useState } from 'react'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { LoadingState } from '@/components/loading-state'
import type { ApiError } from '@/features/api/data-access/api-client'
import { ApiUiError } from '@/features/api/ui/api-ui-error'
import { ApiUiStaleNote } from '@/features/api/ui/api-ui-stale-note'
import { NewsUiFilterChips } from '@/features/news/ui/news-ui-filter-chips'
import { NewsUiList } from '@/features/news/ui/news-ui-list'
import { filterItems, filterTokens } from '@/features/news/util/news-shaping'

type NewsUiContentProps = {
  /** undefined until the portfolio has loaded. */
  holdings: readonly Holding[] | undefined
  mints: readonly string[]
  /** Newest first; undefined until the feed has loaded. */
  items: readonly NewsItem[] | undefined
  error: ApiError | null
  now: Date
  onOpen: (url: string) => void
  onRetry: () => void
}

export function NewsUiContent({ error, holdings, items, mints, now, onOpen, onRetry }: NewsUiContentProps) {
  const [selectedMint, setSelectedMint] = useState<string | null>(null)

  if (holdings !== undefined && mints.length === 0) {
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
  if (holdings === undefined || items === undefined) {
    return error === null ? <LoadingState label="Loading news" /> : <ApiUiError error={error} onRetry={onRetry} />
  }

  const tokens = filterTokens(holdings, mints, items)
  const selected = tokens.find((token) => token.mint === selectedMint) ?? null

  return (
    <View className="gap-4">
      {error === null ? null : <ApiUiStaleNote />}
      {tokens.length > 0 ? (
        <NewsUiFilterChips onSelect={setSelectedMint} selected={selected?.mint ?? null} tokens={tokens} />
      ) : null}
      <NewsUiList
        filterSymbol={selected?.symbol ?? null}
        items={filterItems(items, selected)}
        now={now}
        onOpen={onOpen}
      />
    </View>
  )
}
