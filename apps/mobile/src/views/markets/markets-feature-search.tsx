import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { BackHandler, View } from 'react-native'

import { stockSearch } from '@/config'
import { useStockSearch } from '@/features/markets/data-access/use-stock-search'
import { MarketsUiSearchField } from '@/features/markets/ui/markets-ui-search-field'
import { MarketsUiSearchResults } from '@/features/markets/ui/markets-ui-search-results'
import type { BoardRow } from '@/features/markets/util/board/market-board'
import type { MarketPhase } from '@/features/after-hours/util/phase/market-phase'
import { searchQuery } from '@/features/markets/util/board/stock-search'
import { useTheme } from '@/platform/shell/use-theme'

type MarketsFeatureSearchProps = {
  phase: MarketPhase
  rows: readonly BoardRow[]
  followed: readonly string[]
  /** The text that the box starts with, for a text that was shared into the app. */
  initialText?: string | undefined
  onOpen: (ticker: string) => void
  onToggleFollow: (ticker: string) => void
  onClose: () => void
}

/** Search over every tokenized stock, listed or not: a stock with no reliable price can still be found and followed. */
export function MarketsFeatureSearch({
  followed,
  initialText,
  onClose,
  onOpen,
  onToggleFollow,
  phase,
  rows,
}: MarketsFeatureSearchProps) {
  const [text, setText] = useState(initialText ?? '')
  const search = useStockSearch(text)
  const { mutedColor } = useTheme()
  // Android back closes the search first, while Markets is the screen on top; a second back leaves the screen.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        onClose()
        return true
      })
      return () => subscription.remove()
    }, [onClose]),
  )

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
