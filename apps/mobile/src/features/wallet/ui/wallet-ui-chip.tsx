import { Pressable } from 'react-native'

import { AddressText } from '@/components/ui/data/address-text'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'

type WalletUiChipProps = {
  onPress: () => void
  signedIn: boolean
  /** The connected wallet, with its .skr name when it has one; null while no wallet is connected. */
  wallet: { address: string; name: string | null } | null
}

/** Connect, or the wallet with a check once it has signed in. It is the way into the wallet section from the home screen. */
export function WalletUiChip({ onPress, signedIn, wallet }: WalletUiChipProps) {
  const accessibilityLabel =
    wallet === null
      ? 'Connect a wallet'
      : `Wallet ${wallet.name ?? wallet.address}, ${signedIn ? 'signed in' : 'not signed in'}`

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className="h-9 flex-row items-center gap-1.5 rounded-control bg-app-chip px-3"
      hitSlop={6}
      onPress={onPress}
      testID="wallet-chip"
    >
      {wallet === null ? <Icon colorClassName="accent-app-muted" name="wallet-outline" size={16} /> : null}
      {wallet === null || wallet.name !== null ? (
        <Text className="text-label" numberOfLines={1} weight="medium">
          {wallet?.name ?? 'Connect'}
        </Text>
      ) : (
        <AddressText address={wallet.address} className="text-label text-app-ink" />
      )}
      {signedIn ? <Icon colorClassName="accent-app-status-ok" name="checkmark-circle" size={16} /> : null}
    </Pressable>
  )
}
