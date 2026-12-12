import { useState } from 'react'
import { View } from 'react-native'

import { stockSearch } from '@/config'
import { useStockSearch } from '@/features/markets/data-access/use-stock-search'
import { MarketsUiSearchField } from '@/features/markets/ui/markets-ui-search-field'
import { MarketsUiSearchResults } from '@/features/markets/ui/markets-ui-search-results'
import type { BoardRow } from '@/features/markets/util/market-board'
import type { MarketPhase } from '@/features/markets/util/market-phase'
import { searchQuery } from '@/features/markets/util/stock-search'
import { useTheme } from '@/features/shell/data-access/use-theme'

type MarketsFeatureSearchProps = {
  phase: MarketPhase
  rows: readonly BoardRow[]
  followed: readonly string[]
  onOpen: (ticker: string) => void
  onToggleFollow: (ticker: string) => void
  onClose: () => void
}

/** Search over every tokenized stock, listed or not: a stock with no reliable price can still be found and followed. */
export function MarketsFeatureSearch({
  followed,
  onClose,
  onOpen,
  onToggleFollow,
  phase,
  rows,
}: MarketsFeatureSearchProps) {
  const [text, setText] = useState('')
  const search = useStockSearch(text)
  const { mutedColor } = useTheme()

  return (
    <View>
      <MarketsUiSearchField onChangeText={setText} onClose={onClose} placeholderColor={mutedColor} text={text} />
      <MarketsUiSearchResults
        error={search.error}
        followed={followed}
        hits={search.hits}
        isSearching={search.isSearching}
        onOpen={onOpen}
        onRetry={search.refetch}
        onToggleFollow={onToggleFollow}
        phase={phase}
        query={searchQuery(text, stockSearch) ?? ''}
        rows={rows}
      />
    </View>
  )
}
