import type { ReactNode } from 'react'
import { View } from 'react-native'

import { EmptyState } from '@/components/empty-state'
import { Card } from '@/components/card'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

type WalletFeatureConnectCardProps = {
  connect: () => Promise<unknown>
  /** An extra action under the connect button, for example a sample wallet. */
  secondaryAction?: ReactNode
}

export function WalletFeatureConnectCard({ connect, secondaryAction }: WalletFeatureConnectCardProps) {
  return (
    <Card>
      <EmptyState
        action={
          <View className="gap-2">
            <WalletUiConnectButton connect={connect} size="lg" />
            {secondaryAction}
          </View>
        }
        description="Connect a Solana wallet to see what your tokens are worth. The app only reads the public address."
        icon="wallet-outline"
        title="No wallet connected"
      />
    </Card>
  )
}
