import { Pressable, ScrollView } from 'react-native'
import { cn } from '@/lib/cn'

import { Text } from '@/components/text'
import type { NewsToken } from '@/features/news/util/news-shaping'

// A chip is 34 dp tall; this reaches the 44 dp tap target. Only up and down: the next chip is 8 dp away.
const CHIP_HIT_SLOP = { top: 5, bottom: 5 } as const

type NewsUiFilterChipsProps = {
  tokens: readonly NewsToken[]
  /** Mint of the chosen token, or null for all. */
  selected: string | null
  onSelect: (mint: string | null) => void
}

function FilterChip({ label, onPress, selected }: { label: string; onPress: () => void; selected: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn('rounded-control px-3 py-2', selected ? 'bg-app-ink' : 'bg-app-chip')}
      hitSlop={CHIP_HIT_SLOP}
      onPress={onPress}
    >
      <Text className={cn('text-label', selected ? 'text-app-card' : 'text-app-muted')} weight="semibold">
        {label}
      </Text>
    </Pressable>
  )
}

export function NewsUiFilterChips({ onSelect, selected, tokens }: NewsUiFilterChipsProps) {
  return (
    <ScrollView contentContainerClassName="gap-2" horizontal showsHorizontalScrollIndicator={false}>
      <FilterChip label="All" onPress={() => onSelect(null)} selected={selected === null} />
      {tokens.map((token) => (
        <FilterChip
          key={token.mint}
          label={token.symbol}
          onPress={() => onSelect(token.mint)}
          selected={selected === token.mint}
        />
      ))}
    </ScrollView>
  )
}
