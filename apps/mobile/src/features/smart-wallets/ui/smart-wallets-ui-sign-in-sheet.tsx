import { Modal, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

type SmartWalletsUiSignInSheetProps = {
  connect: () => Promise<unknown>
  /** What went wrong after the wallet answered; null before. */
  note: string | null
  onClose: () => void
}

/** Following is saved for the wallet that signed in, so a follow without a sign-in asks for it here. */
export function SmartWalletsUiSignInSheet({ connect, note, onClose }: SmartWalletsUiSignInSheetProps) {
  const { bottom } = useSafeAreaInsets()

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible>
      <View className="flex-1 justify-end bg-black/60">
        <Pressable accessibilityLabel="Close" className="flex-1" onPress={onClose} />
        <View
          className="gap-4 rounded-t-card border border-app-hairline bg-app-card px-4 pt-6"
          style={{ paddingBottom: bottom + 16 }}
          testID="wallet-sign-in-sheet"
        >
          <View className="gap-1">
            <Text className="text-title" weight="semibold">
              Sign in to follow wallets
            </Text>
            <Text className="text-body text-app-muted">
              The wallets you follow are saved on this phone for the wallet you sign in with. Signing in proves the
              wallet is yours. It sends nothing and costs nothing.
            </Text>
          </View>
          {note === null ? null : <Text className="text-label text-app-muted">{note}</Text>}
          <WalletUiConnectButton connect={connect} />
          <Button onPress={onClose} variant="ghost">
            Not now
          </Button>
        </View>
      </View>
    </Modal>
  )
}
