import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'

type MarketsUiStatusPillProps = { isOpen: boolean }

/**
 * The state of the exchange as a pill: a dot and "Open" or "Closed". The dot is the brand live dot while the exchange
 * trades and muted while it is closed; the word says the same, so the colour is never the only sign.
 */
export function MarketsUiStatusPill({ isOpen }: MarketsUiStatusPillProps) {
  return (
    <View
      className="h-6 flex-row items-center gap-1.5 self-start rounded-full bg-app-chip px-2.5"
      testID="market-status-pill"
    >
      <View className={cn('size-1.5 rounded-full', isOpen ? 'bg-app-brand' : 'bg-app-muted')} />
      <Text className="text-caption" weight="semibold">
        {isOpen ? 'Open' : 'Closed'}
      </Text>
    </View>
  )
}
