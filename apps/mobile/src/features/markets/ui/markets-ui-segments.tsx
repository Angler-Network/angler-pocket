import { Pressable, View } from 'react-native'

import { Text } from '@/components/text'
import { cn } from '@/lib/cn'

export type Segment = 'movers' | 'news' | 'following'

const SEGMENTS: readonly { key: Segment; label: string }[] = [
  { key: 'movers', label: 'Movers' },
  { key: 'news', label: 'News' },
  { key: 'following', label: 'Following' },
]

type MarketsUiSegmentsProps = {
  selected: Segment
  onSelect: (segment: Segment) => void
}

export function MarketsUiSegments({ onSelect, selected }: MarketsUiSegmentsProps) {
  return (
    <View accessibilityRole="tablist" className="flex-row gap-2 px-4 py-2">
      {SEGMENTS.map(({ key, label }) => {
        const isSelected = key === selected
        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            className={cn(
              'h-12 justify-center rounded-full px-4',
              isSelected ? 'bg-app-selected' : 'active:bg-app-chip',
            )}
            key={key}
            onPress={() => onSelect(key)}
            testID={`segment-${key}`}
          >
            <Text
              className={cn('text-label', isSelected ? 'text-app-ink' : 'text-app-muted')}
              weight={isSelected ? 'semibold' : 'medium'}
            >
              {label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
