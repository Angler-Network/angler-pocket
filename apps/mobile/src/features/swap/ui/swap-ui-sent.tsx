import { Button } from 'heroui-native/button'
import { Linking, View } from 'react-native'

import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { links } from '@/config'

type SwapUiSentProps = {
  signature: string
  onDone: () => void
}

export function SwapUiSent({ onDone, signature }: SwapUiSentProps) {
  return (
    <Card>
      <EmptyState
        action={
          <View className="gap-3">
            <Button
              onPress={() => void Linking.openURL(`${links.explorerTransaction}${signature}`)}
              size="lg"
              variant="outline"
            >
              View on Solscan
            </Button>
            <Button onPress={onDone} size="lg">
              Done
            </Button>
          </View>
        }
        description="Your wallet sent the swap. It can take a few seconds to settle."
        icon="checkmark-circle-outline"
        title="Swap sent"
      />
    </Card>
  )
}
