import { Button, type ButtonRootProps } from 'heroui-native/button'
import { type PropsWithChildren, useState } from 'react'
import { View } from 'react-native'

import { Text } from '@/components/text'
import { connectFailureMessage } from '@/features/wallet/util/connect-failure'

export function WalletUiConnectButton({
  children = 'Connect Wallet',
  connect,
  size,
}: PropsWithChildren<{ connect: () => Promise<unknown>; size?: ButtonRootProps['size'] }>) {
  const [failure, setFailure] = useState<string | null>(null)

  async function handleConnect() {
    setFailure(null)
    try {
      await connect()
    } catch (error) {
      setFailure(connectFailureMessage(error))
    }
  }

  return (
    <View className="gap-2">
      <Button size={size} onPress={() => void handleConnect()}>
        {children}
      </Button>
      {failure === null ? null : (
        <Text accessibilityRole="alert" className="text-center text-sm text-app-danger" testID="connect-failure">
          {failure}
        </Text>
      )}
    </View>
  )
}
