import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/button'

type AfterHoursUiActionsProps = {
  onBuy: () => void
  onSell: () => void
  /** True only when the wallet is known to hold none of the token. */
  holdsNone: boolean
}

/** Pinned to the bottom of the stock screen: one row, two buttons. Follow is in the app bar. */
export function AfterHoursUiActions({ holdsNone, onBuy, onSell }: AfterHoursUiActionsProps) {
  const { bottom } = useSafeAreaInsets()

  return (
    <View className="border-t border-app-hairline bg-app-card" style={{ paddingBottom: bottom }}>
      <View className="w-full max-w-content flex-row gap-3 self-center px-4 py-3">
        <Button className="flex-1" isDisabled={holdsNone} onPress={onSell} testID="sell-button" variant="outline">
          {holdsNone ? 'You hold none' : 'Sell'}
        </Button>
        <Button className="flex-1" onPress={onBuy} testID="buy-button">
          Buy
        </Button>
      </View>
    </View>
  )
}
