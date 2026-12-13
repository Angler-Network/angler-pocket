import { Linking, Modal, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Button } from '@/components/button'
import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import { links } from '@/config'

type SwapUiSentProps = {
  signature: string
  /** What was paid and what comes in, for example "10 USDC" and "0.0782 NVDAx". */
  paid: string
  received: string
  onDone: () => void
}

/**
 * Over the trade screen once the wallet has sent the transaction. The app has its signature, not its confirmation, so the
 * sheet says it was submitted and what it should give; the link shows whether it landed.
 */
export function SwapUiSent({ onDone, paid, received, signature }: SwapUiSentProps) {
  const { bottom } = useSafeAreaInsets()

  return (
    <Modal animationType="slide" onRequestClose={onDone} transparent visible>
      <View className="flex-1 justify-end bg-black/60">
        <Pressable accessibilityLabel="Close" className="flex-1" onPress={onDone} />
        <View
          className="gap-4 rounded-t-card border border-app-hairline bg-app-card px-4 pt-6"
          style={{ paddingBottom: bottom + 16 }}
          testID="trade-sent-sheet"
        >
          <View className="flex-row items-center gap-3">
            <Icon colorClassName="accent-app-brand-ink" name="paper-plane" size={28} />
            <Text className="text-title" weight="semibold">
              Trade submitted
            </Text>
          </View>
          <View className="gap-1">
            <Text className="text-body">{`${paid} for about ${received}`}</Text>
            <Text className="text-label text-app-muted">
              Your wallet sent it to Solana. It settles in a few seconds: the transaction shows when it is confirmed.
            </Text>
          </View>
          <Button
            onPress={() => void Linking.openURL(`${links.explorerTransaction}${signature}`)}
            size="lg"
            testID="view-transaction"
            variant="outline"
          >
            View transaction
          </Button>
          <Button onPress={onDone} size="lg" testID="trade-done">
            Done
          </Button>
        </View>
      </View>
    </Modal>
  )
}
