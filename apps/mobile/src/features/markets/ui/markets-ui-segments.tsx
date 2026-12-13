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

/** Line tabs: the selected one is ink with a brand underline, the others muted. */
export function MarketsUiSegments({ onSelect, selected }: MarketsUiSegmentsProps) {
  return (
    <View accessibilityRole="tablist" className="mx-4 flex-row border-b border-app-hairline">
      {SEGMENTS.map(({ key, label }) => {
        const isSelected = key === selected
        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            className="h-12 justify-center px-3 active:bg-app-chip"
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
            {isSelected ? <View className="absolute inset-x-3 -bottom-px h-0.5 bg-app-brand" /> : null}
          </Pressable>
        )
      })}
    </View>
  )
}
