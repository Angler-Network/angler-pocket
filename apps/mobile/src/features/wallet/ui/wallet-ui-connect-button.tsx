import { type ComponentProps, type PropsWithChildren, useState } from 'react'
import { View } from 'react-native'

import { Button } from '@/components/button'
import { Text } from '@/components/text'
import { describeConnectFailure, type ConnectFailure } from '@/features/wallet/util/connect-failure'
import { cn } from '@/lib/cn'

export function WalletUiConnectButton({
  children = 'Connect Wallet',
  connect,
  size,
}: PropsWithChildren<{ connect: () => Promise<unknown>; size?: ComponentProps<typeof Button>['size'] }>) {
  const [failure, setFailure] = useState<ConnectFailure | null>(null)
  const [isPending, setPending] = useState(false)

  async function handleConnect() {
    setFailure(null)
    setPending(true)
    try {
      await connect()
    } catch (error) {
      setFailure(describeConnectFailure(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <View className="gap-2">
      <Button isDisabled={isPending} size={size} onPress={() => void handleConnect()}>
        {children}
      </Button>
      {failure === null ? null : (
        <Text
          accessibilityRole="alert"
          className={cn('text-center text-label', failure.kind === 'failed' ? 'text-app-danger' : 'text-app-muted')}
          testID="connect-failure"
        >
          {failure.message}
        </Text>
      )}
    </View>
  )
}
