import { Pressable } from 'react-native'

import { Icon } from '@/components/icon'
import { Text } from '@/components/text'

type WalletUiChipProps = {
  /** The .skr name or the short address; null while no wallet is connected. */
  label: string | null
  onPress: () => void
  signedIn: boolean
}

/** Connect, or the wallet with a check once it has signed in. It is the way into the wallet section from the home screen. */
export function WalletUiChip({ label, onPress, signedIn }: WalletUiChipProps) {
  const accessibilityLabel =
    label === null ? 'Connect a wallet' : `Wallet ${label}, ${signedIn ? 'signed in' : 'not signed in'}`

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className="h-9 flex-row items-center gap-1.5 rounded-control bg-app-chip px-3"
      hitSlop={6}
      onPress={onPress}
      testID="wallet-chip"
    >
      {label === null ? <Icon colorClassName="accent-app-muted" name="wallet-outline" size={16} /> : null}
      <Text className="text-[13px] leading-[18px]" numberOfLines={1} weight="medium">
        {label ?? 'Connect'}
      </Text>
      {signedIn ? <Icon colorClassName="accent-app-up" name="checkmark-circle" size={16} /> : null}
    </Pressable>
  )
}
