import type { Account } from '@wallet-ui/react-native-kit'
import { Button } from '@/components/ui/button'
import { useToast } from 'heroui-native/toast'
import { View } from 'react-native'

import { Card, CardHeader } from '@/components/ui/data/card'
import { TableRow } from '@/components/ui/data/table'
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
    <Card>
      <CardHeader meta={account.label ?? 'Mobile wallet'} title="Wallet" />
      <TableRow>
        <View className="flex-1">
          <WalletUiIdentity address={account.address} {...identity} />
        </View>
      </TableRow>
      <TableRow last>
        <Button
          className="flex-1"
          isDisabled={isDisconnecting}
          onPress={handleDisconnect}
          testID="disconnect-button"
          variant="outline"
        >
          Disconnect
        </Button>
      </TableRow>
    </Card>
  )
}
