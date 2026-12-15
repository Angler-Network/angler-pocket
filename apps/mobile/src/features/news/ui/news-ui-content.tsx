import type { Holding, NewsItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Button } from '@/components/ui/button'
import { NewsSkeleton } from '@/components/ui/feedback/news-skeleton'
import { Card, CardHeader } from '@/components/ui/data/card'
import { StateFrame } from '@/components/ui/feedback/state-frame'
import type { ApiError } from '@/platform/api/api-client'
import { ApiUiStaleNote } from '@/components/api/api-ui-stale-note'
import { errorCopy } from '@/platform/api/error-copy'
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

/**
 * The news about the tokens of the wallet as one Angler list card: the title and the count, the filter chips under it,
 * then the feed rows. Loading and a failed load stay inside the card, so the section keeps its place.
 */
export function NewsUiContent(props: NewsUiContentProps) {
  const { chips, error, holdings, items, now, onRetry, onSelect, selectedMint, symbols } = props
  const selected = chips.find((chip) => chip.mint === selectedMint) ?? null
  const loaded = holdings !== undefined && items !== undefined

  return (
    <View className="gap-2">
      {error !== null && loaded ? <ApiUiStaleNote /> : null}
      <Card>
        <CardHeader meta={loaded ? String(items.length) : undefined} title="News about your tokens" />
        {holdings === undefined ? null : (
          <View className="border-b border-app-hairline px-4 py-1.5">
            <NewsUiFilterChips onSelect={onSelect} selected={selectedMint} tokens={chips} />
          </View>
        )}
        {loaded ? (
          <NewsUiList filterSymbol={selected?.symbol ?? null} items={items} now={now} symbols={symbols} />
        ) : error === null ? (
          <NewsSkeleton />
        ) : (
          <StateFrame
            action={
              <Button onPress={onRetry} variant="outline">
                Try again
              </Button>
            }
            framed={false}
            icon="cloud-offline-outline"
            tone="danger"
            {...errorCopy(error, 'News')}
          />
        )}
      </Card>
    </View>
  )
}
