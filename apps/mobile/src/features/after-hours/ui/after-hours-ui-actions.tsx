import { Button } from 'heroui-native/button'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Icon } from '@/components/icon'

type AfterHoursUiActionsProps = {
  ticker: string
  isFollowed: boolean
  /** False until the saved list has loaded, so the button does not flash the wrong label. */
  followLoaded: boolean
  onToggleFollow: () => void
  onBuy: () => void
  onSell: () => void
}

/**
 * Pinned to the bottom of the story screen, so Follow, Buy and Sell are in reach without a scroll. Buy and Sell share one
 * row in equal halves; Follow has the full row above them. The widths do not depend on a label, so nothing wraps or
 * overflows at 360 dp, at 1080 px or with a large font.
 */
export function AfterHoursUiActions({
  followLoaded,
  isFollowed,
  onBuy,
  onSell,
  onToggleFollow,
  ticker,
}: AfterHoursUiActionsProps) {
  const { bottom } = useSafeAreaInsets()

  return (
    <View className="border-t border-app-hairline bg-app-card" style={{ paddingBottom: bottom }}>
      <View className="w-full max-w-content gap-2 self-center px-4 py-3">
        <Button
          accessibilityLabel={isFollowed ? `Stop following ${ticker}` : `Follow ${ticker}`}
          className="w-full"
          isDisabled={!followLoaded}
          onPress={onToggleFollow}
          size="lg"
          testID="follow-button"
          variant="outline"
        >
          {isFollowed ? (
            <>
              <Icon colorClassName="accent-app-ink" name="checkmark" size={18} />
              <Button.Label>Following</Button.Label>
            </>
          ) : (
            `Follow ${ticker}`
          )}
        </Button>
        <View className="flex-row gap-3">
          <Button className="flex-1" onPress={onBuy} size="lg" testID="buy-button">
            Buy
          </Button>
          <Button className="flex-1" onPress={onSell} size="lg" testID="sell-button" variant="outline">
            Sell
          </Button>
        </View>
      </View>
    </View>
  )
}
