import { ScrollView } from 'react-native'

import { FilterChip } from '@/components/ui/chips/filter-chip'
import type { NewsToken } from '@/features/news/util/news-shaping'

type NewsUiFilterChipsProps = {
  tokens: readonly NewsToken[]
  /** Mint of the chosen token, or null for all. */
  selected: string | null
  onSelect: (mint: string | null) => void
}

/** One Angler filter chip per token of the wallet, and All first. */
export function NewsUiFilterChips({ onSelect, selected, tokens }: NewsUiFilterChipsProps) {
  return (
    <ScrollView contentContainerClassName="gap-2 py-1.5" horizontal showsHorizontalScrollIndicator={false}>
      <FilterChip label="All" onPress={() => onSelect(null)} pressed={selected === null} />
      {tokens.map((token) => (
        <FilterChip
          key={token.mint}
          label={token.symbol}
          onPress={() => onSelect(token.mint)}
          pressed={selected === token.mint}
        />
      ))}
    </ScrollView>
  )
}
