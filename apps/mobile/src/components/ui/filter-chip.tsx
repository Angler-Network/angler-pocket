import type { ReactNode } from 'react'
import { Pressable } from 'react-native'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'

// The chip is 32 tall on a phone; the hit area reaches 44.
const HIT_SLOP = 6

type FilterChipProps = {
  label: string
  pressed: boolean
  onPress: () => void
  leading?: ReactNode
  testID?: string
}

/** The Angler filter chip: grey and muted when off; selected surface, a strong hairline and ink when on. */
export function FilterChip({ label, leading, onPress, pressed, testID }: FilterChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: pressed }}
      className={cn(
        'h-8 flex-row items-center gap-1.5 rounded-md border px-3',
        pressed
          ? 'border-app-hairline-strong bg-app-selected'
          : 'border-transparent bg-app-chip active:bg-app-selected',
      )}
      hitSlop={HIT_SLOP}
      onPress={onPress}
      testID={testID}
    >
      {leading}
      <Text
        className={cn('text-label', pressed ? 'text-app-ink' : 'text-app-muted')}
        numberOfLines={1}
        weight={pressed ? 'semibold' : 'medium'}
      >
        {label}
      </Text>
    </Pressable>
  )
}
