import { StatusBar } from 'expo-status-bar'
import { useToast } from 'heroui-native/toast'

import { useConnectWallet } from '@/features/wallet/data-access/use-connect-wallet'
import { useWelcome } from '@/features/welcome/data-access/use-welcome'
import { WelcomeUiContent } from '@/features/welcome/ui/welcome-ui-content'

/** The first run: connect and sign in with one wallet sheet, or look around first. The route goes away once it is seen. */
export function WelcomeFeatureEntry() {
  const { markSeen } = useWelcome()
  const connectWallet = useConnectWallet()
  const { toast } = useToast()

  async function connect() {
    const outcome = await connectWallet()
    toast.show({
      label: outcome === 'signed-in' ? 'Signed in' : 'Wallet connected',
      placement: 'bottom',
      variant: 'success',
    })
    await markSeen()
  }

  return (
    <>
      <StatusBar style="light" />
      <WelcomeUiContent onConnect={connect} onSkip={() => void markSeen()} />
    </>
  )
}
