import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/button'
import type { TradeButton } from '@/features/swap/util/trade-state'

type SwapUiFooterProps = {
  button: TradeButton
  onSign: () => void
  onRefresh: () => void
}

/** Pinned under the page, so the money action is in reach on a small phone. It is the one primary (accent) button of the screen. */
export function SwapUiFooter({ button, onRefresh, onSign }: SwapUiFooterProps) {
  const { bottom } = useSafeAreaInsets()

  return (
    <View className="border-t border-app-hairline bg-app-card" style={{ paddingBottom: bottom }}>
      <View className="w-full max-w-content self-center px-4 py-3">
        <Button
          isDisabled={button.kind === 'off'}
          onPress={button.kind === 'refresh' ? onRefresh : onSign}
          size="lg"
          testID="confirm-button"
          variant={button.kind === 'refresh' ? 'outline' : 'primary'}
        >
          {button.label}
        </Button>
      </View>
    </View>
  )
}
