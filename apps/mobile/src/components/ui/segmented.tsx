import { Pressable, View } from 'react-native'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'

// The options are 28 tall in a 32 track, as on Angler Trade; the hit area reaches 44.
const HIT_SLOP = { top: 8, bottom: 8 } as const

type SegmentedOption<Id extends string> = { id: Id; label: string }

type SegmentedProps<Id extends string> = {
  options: readonly SegmentedOption<Id>[]
  value: Id
  onChange: (id: Id) => void
  /** What the options choose, for a screen reader: "Range". */
  label: string
}

/**
 * The range control of Angler Trade: a chip-coloured track with the options in it; the chosen one is a raised card in ink,
 * the others muted. Each option is as wide as its label, so "Since close" does not wrap.
 */
export function Segmented<Id extends string>({ label, onChange, options, value }: SegmentedProps<Id>) {
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="tablist"
      className="flex-row gap-0.5 rounded-control bg-app-chip p-0.5"
    >
      {options.map(({ id, label: optionLabel }) => {
        const selected = id === value
        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            className={cn('h-7 grow items-center justify-center rounded-md px-2.5', selected && 'bg-app-card')}
            hitSlop={HIT_SLOP}
            key={id}
            onPress={() => onChange(id)}
          >
            <Text className={cn('text-caption', selected ? 'text-app-ink' : 'text-app-muted')} weight="semibold">
              {optionLabel}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
