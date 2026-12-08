import { Button } from 'heroui-native/button'
import { View } from 'react-native'

import { AfterHoursUiThinWarning } from '@/features/after-hours/ui/after-hours-ui-thin-warning'

type AfterHoursUiActionsProps = {
  ticker: string
  isFollowed: boolean
  /** False until the saved list has loaded, so the button does not flash the wrong label. */
  followLoaded: boolean
  onToggleFollow: () => void
  /** The pool is thin: a warning stands above Buy and Sell. */
  thinLiquidity: boolean
  onBuy: () => void
  onSell: () => void
}

export function AfterHoursUiActions({
  followLoaded,
  isFollowed,
  onBuy,
  onSell,
  onToggleFollow,
  thinLiquidity,
  ticker,
}: AfterHoursUiActionsProps) {
  return (
    <View className="gap-3">
      <Button
        accessibilityLabel={isFollowed ? `Stop following ${ticker}` : `Follow ${ticker}`}
        isDisabled={!followLoaded}
        onPress={onToggleFollow}
        size="lg"
        variant={isFollowed ? 'outline' : 'primary'}
      >
        {isFollowed ? 'Following' : `Follow ${ticker}`}
      </Button>
      {thinLiquidity ? <AfterHoursUiThinWarning /> : null}
      <View className="flex-row gap-3">
        <Button className="flex-1" onPress={onBuy} size="lg">
          Buy
        </Button>
        <Button className="flex-1" onPress={onSell} size="lg" variant="outline">
          Sell
        </Button>
      </View>
    </View>
  )
}
