import { Button, type ButtonRootProps } from 'heroui-native/button'
import { useToast } from 'heroui-native/toast'
import type { PropsWithChildren } from 'react'

import { classifyWalletError } from '@/features/swap/util/wallet-error'
import { formatError } from '@/features/wallet/util/format-error'

const WALLET_CONNECT_TOAST_ID = 'wallet-connect-error'

function isWalletSessionDismissed(error: unknown) {
  const code = error !== null && typeof error === 'object' && 'code' in error ? String(error.code) : ''
  const message = formatError(error)

  return (
    code === 'Session not established: Local association cancelled by user' ||
    message.includes('CancellationException') ||
    message.includes('Local association cancelled by user')
  )
}

export function WalletUiConnectButton({
  children = 'Connect Wallet',
  connect,
  size,
}: PropsWithChildren<{ connect: () => Promise<unknown>; size?: ButtonRootProps['size'] }>) {
  const { toast } = useToast()

  async function handleConnect() {
    try {
      toast.hide(WALLET_CONNECT_TOAST_ID)
      await connect()
    } catch (error) {
      if (classifyWalletError(error, 'connect') === 'cancelled' || isWalletSessionDismissed(error)) return

      toast.show({
        actionLabel: 'Try again',
        description: formatError(error),
        duration: 'persistent',
        id: WALLET_CONNECT_TOAST_ID,
        label: 'Could not connect wallet',
        onActionPress: ({ hide }) => {
          hide(WALLET_CONNECT_TOAST_ID)
          void handleConnect()
        },
        placement: 'bottom',
        variant: 'danger',
      })
    }
  }

  return (
    <Button size={size} onPress={() => void handleConnect()}>
      {children}
    </Button>
  )
}
