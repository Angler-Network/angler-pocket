import { Pressable, View } from 'react-native'

import { Text } from '@/components/text'
import { cn } from '@/lib/cn'

// The chips are 36 dp tall; this reaches the 44 dp tap target. Only up and down: the next chip is 8 dp away.
const CHIP_HIT_SLOP = { top: 4, bottom: 4 } as const

type TimeframeOption<Id extends string> = { id: Id; label: string }

type TimeframeChipsProps<Id extends string> = {
  onChange: (id: Id) => void
  options: readonly TimeframeOption<Id>[]
  value: Id
}

/** One chip per range, as wide as its label, so a long label such as "Since close" does not wrap. */
export function TimeframeChips<Id extends string>({ onChange, options, value }: TimeframeChipsProps<Id>) {
  return (
    <View className="flex-row gap-2">
      {options.map(({ id, label }) => {
        const selected = id === value
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            hitSlop={CHIP_HIT_SLOP}
            className={cn(
              'min-h-9 grow items-center justify-center rounded-control px-3',
              selected ? 'bg-app-selected' : 'bg-app-chip',
            )}
            key={id}
            onPress={() => onChange(id)}
          >
            <Text className={cn('text-label', selected ? 'text-app-ink' : 'text-app-muted')} weight="semibold">
              {label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
