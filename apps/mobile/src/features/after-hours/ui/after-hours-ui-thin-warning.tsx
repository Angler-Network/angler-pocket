import { View } from 'react-native'

import { Text } from '@/components/text'
import { AfterHoursUiThinChip } from '@/features/after-hours/ui/after-hours-ui-thin-chip'

/** Before a quote: the pool is small. The price impact of the quote is the guard; this says why to look at it. */
export function AfterHoursUiThinWarning() {
  return (
    <View accessibilityRole="alert" className="items-start gap-1 px-1">
      <AfterHoursUiThinChip />
      <Text className="text-sm text-app-muted">
        The pool of this token is small, so a trade can move the price a lot. The quote shows the price impact before
        you sign.
      </Text>
    </View>
  )
}
