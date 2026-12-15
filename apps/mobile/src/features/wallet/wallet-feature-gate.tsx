import { Button } from '@/components/ui/button'
import type { PropsWithChildren } from 'react'

import { SectionHeader } from '@/features/wallet/ui/wallet-ui-section-header'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { useConnectWallet } from '@/features/wallet/data-access/use-connect-wallet'
import { WalletFeatureConnectCard } from '@/features/wallet/wallet-feature-connect-card'

/** Shows the connect card until a wallet is chosen; then the sample notice, if any, above the children. */
export function WalletFeatureGate({ children }: PropsWithChildren) {
  const connect = useConnectWallet()
  const { address, canTrySample, exitSample, isSample, trySample } = useActiveWallet()

  if (address === null) {
    const sampleButton = canTrySample ? (
      <Button onPress={trySample} variant="outline">
        Try a sample wallet
      </Button>
    ) : null
    return <WalletFeatureConnectCard connect={connect} secondaryAction={sampleButton} />
  }

  return (
    <>
      {isSample ? (
        <SectionHeader actionLabel="Exit" onActionPress={exitSample} title="Sample wallet, not yours" />
      ) : null}
      {children}
    </>
  )
}
