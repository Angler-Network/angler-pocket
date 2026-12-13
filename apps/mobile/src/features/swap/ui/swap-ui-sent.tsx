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

/** Over the trade screen once the wallet has sent the transaction: the amounts and the link to the transaction. */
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
            <Icon colorClassName="accent-app-status-ok" name="checkmark-circle" size={32} />
            <Text className="text-title" weight="semibold">
              Trade sent
            </Text>
          </View>
          <View className="gap-1">
            <Text className="text-body">{`You paid ${paid}`}</Text>
            <Text className="text-body">{`You get about ${received}`}</Text>
            <Text className="text-label text-app-muted">Your wallet sent it. It settles in a few seconds.</Text>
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
