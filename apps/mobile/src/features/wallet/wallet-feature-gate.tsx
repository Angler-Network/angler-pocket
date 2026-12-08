import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Button } from 'heroui-native/button'
import type { PropsWithChildren } from 'react'

import { SectionHeader } from '@/components/section-header'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { WalletFeatureConnectCard } from '@/features/wallet/wallet-feature-connect-card'

/** Shows the connect card until a wallet is chosen; then the sample notice, if any, above the children. */
export function WalletFeatureGate({ children }: PropsWithChildren) {
  const { connect } = useMobileWallet()
  const { address, canTrySample, exitSample, isSample, trySample } = useActiveWallet()

  if (address === null) {
    const sampleButton = canTrySample ? (
      <Button onPress={trySample} size="lg" variant="outline">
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
