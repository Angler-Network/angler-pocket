import { ohlcvTimeframeSchema, type OhlcvTimeframe } from '@angler-pocket/shared'
import { cn } from 'heroui-native/utils'
import { Pressable, View } from 'react-native'

import { Text } from '@/components/text'

type TimeframeChipsProps = {
  onChange: (timeframe: OhlcvTimeframe) => void
  value: OhlcvTimeframe
}

export function TimeframeChips({ onChange, value }: TimeframeChipsProps) {
  return (
    <View className="flex-row gap-2">
      {ohlcvTimeframeSchema.options.map((timeframe) => {
        const selected = timeframe === value
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            className={cn(
              'min-h-9 flex-1 items-center justify-center rounded-control',
              selected ? 'bg-app-selected' : 'bg-app-chip',
            )}
            key={timeframe}
            onPress={() => onChange(timeframe)}
          >
            <Text className={cn('text-sm', selected ? 'text-app-ink' : 'text-app-muted')} weight="semibold">
              {timeframe}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
