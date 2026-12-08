import { EmptyState } from '@/components/empty-state'
import { Card } from '@/components/card'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

export function WalletFeatureConnectCard({ connect }: { connect: () => Promise<unknown> }) {
  return (
    <Card>
      <EmptyState
        action={<WalletUiConnectButton connect={connect} size="lg" />}
        description="Connect a Solana wallet to see what your tokens are worth. The app only reads the public address."
        icon="wallet-outline"
        title="No wallet connected"
      />
    </Card>
  )
}
