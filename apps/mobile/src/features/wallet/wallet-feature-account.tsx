import type { Account } from '@wallet-ui/react-native-kit'
import { Button } from '@/components/button'
import { useToast } from 'heroui-native/toast'

import { Card } from '@/components/ui/card'
import { Text } from '@/components/text'
import { useWalletDisconnect } from '@/features/wallet/data-access/use-wallet-disconnect'
import { useSeekerIdentity } from '@/features/wallet/data-access/use-seeker-identity'
import { WalletUiIdentity } from '@/features/wallet/ui/wallet-ui-identity'
import { formatError } from '@/features/wallet/util/format-error'

const WALLET_DISCONNECT_TOAST_ID = 'wallet-disconnect-error'

export function WalletFeatureAccount({ account }: { account: Account }) {
  const { toast } = useToast()
  const identity = useSeekerIdentity(account.address)
  const { isPending: isDisconnecting, mutate: disconnect } = useWalletDisconnect()

  function handleDisconnect() {
    toast.hide(WALLET_DISCONNECT_TOAST_ID)
    disconnect(undefined, {
      onError: (error) =>
        toast.show({
          description: formatError(error),
          id: WALLET_DISCONNECT_TOAST_ID,
          label: 'Could not disconnect wallet',
          placement: 'bottom',
          variant: 'danger',
        }),
    })
  }

  return (
    <Card className="gap-3 p-4">
      <Text className="text-title" weight="semibold">
        {account.label ?? 'Mobile wallet'}
      </Text>
      <WalletUiIdentity address={account.address} {...identity} />
      <Button isDisabled={isDisconnecting} onPress={handleDisconnect} testID="disconnect-button" variant="outline">
        Disconnect
      </Button>
    </Card>
  )
}
