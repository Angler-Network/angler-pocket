import { Text } from '@/components/ui/text'

const LIMITS_TEXT =
  'Small samples, a one-hour window. The price following the buy is a correlation, not knowledge of anything.'

/** What the track record can and cannot say; under the title of the tab and of a wallet. */
export function SmartWalletsUiLimits() {
  return (
    <Text className="px-4 pb-3 text-label text-app-muted" testID="wallet-limits">
      {LIMITS_TEXT}
    </Text>
  )
}
