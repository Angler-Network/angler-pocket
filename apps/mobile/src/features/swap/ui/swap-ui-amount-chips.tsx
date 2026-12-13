import { Pressable, View } from 'react-native'

import { Text } from '@/components/text'
import { cn } from '@/lib/cn'

export type AmountChip = {
  id: string
  label: string
  /** Asks for the quote with this chip's amount. */
  onPress: () => void
  selected: boolean
}

type SwapUiAmountChipsProps = {
  chips: AmountChip[]
  disabled: boolean
}

/** One tap sets the amount and asks for the quote. Equal widths: no label wraps at a large font. */
export function SwapUiAmountChips({ chips, disabled }: SwapUiAmountChipsProps) {
  return (
    <View className="flex-row gap-2">
      {chips.map((chip) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled, selected: chip.selected }}
          className={cn(
            'min-h-12 flex-1 items-center justify-center rounded-control border',
            chip.selected ? 'border-app-accent bg-app-selected' : 'border-app-hairline bg-app-chip',
            disabled && 'opacity-60',
          )}
          disabled={disabled}
          key={chip.label}
          onPress={chip.onPress}
          testID={`amount-chip-${chip.id}`}
        >
          <Text className="text-label" weight="semibold">
            {chip.label}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}
