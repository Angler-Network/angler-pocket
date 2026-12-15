import { View } from 'react-native'

import { FilterChip } from '@/components/ui/chips/filter-chip'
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

/** One tap sets the amount and asks for the quote: the Angler filter chips, the chosen one raised. */
export function SwapUiAmountChips({ chips, disabled }: SwapUiAmountChipsProps) {
  return (
    <View
      accessibilityState={{ disabled }}
      className={cn('flex-row flex-wrap gap-2', disabled && 'opacity-60')}
      pointerEvents={disabled ? 'none' : 'auto'}
    >
      {chips.map((chip) => (
        <FilterChip
          key={chip.label}
          label={chip.label}
          onPress={chip.onPress}
          pressed={chip.selected}
          testID={`amount-chip-${chip.id}`}
        />
      ))}
    </View>
  )
}
