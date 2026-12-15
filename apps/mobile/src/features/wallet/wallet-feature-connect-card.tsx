import type { ReactNode } from 'react'
import { View } from 'react-native'

import { StateFrame } from '@/components/ui/feedback/state-frame'
import { Card } from '@/components/ui/data/card'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

type WalletFeatureConnectCardProps = {
  connect: () => Promise<unknown>
  /** An extra action under the connect button, for example a sample wallet. */
  secondaryAction?: ReactNode
  /** What the connection is for, when it is not the portfolio. */
  description?: string
  title?: string
}

export function WalletFeatureConnectCard({
  connect,
  description = 'Connect a Solana wallet to see what your tokens are worth. Your wallet asks you to approve the sign-in and each trade.',
  secondaryAction,
  title = 'No wallet connected',
}: WalletFeatureConnectCardProps) {
  return (
    <Card>
      <StateFrame
        framed={false}
        action={
          <View className="gap-2">
            <WalletUiConnectButton connect={connect} />
            {secondaryAction}
          </View>
        }
        description={description}
        icon="wallet-outline"
        title={title}
      />
    </Card>
  )
}
