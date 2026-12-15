import type { Address } from '@solana/kit'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useRouter } from 'expo-router'

import { useSeekerIdentity } from '@/features/wallet/data-access/use-seeker-identity'
import { useSignedIn } from '@/features/wallet/data-access/use-signed-in'
import { WalletUiChip } from '@/features/wallet/ui/wallet-ui-chip'

/** The wallet chip of the home header. Tapping it opens the wallet section, which is the top of Settings. */
export function WalletFeatureChip() {
  const { account } = useMobileWallet()
  const router = useRouter()
  const openWallet = () => router.navigate('/settings')

  if (account == null) return <WalletUiChip onPress={openWallet} signedIn={false} wallet={null} />
  return <ConnectedChip address={account.address} onPress={openWallet} />
}

function ConnectedChip({ address, onPress }: { address: Address; onPress: () => void }) {
  const { signedIn } = useSignedIn()
  const { domain } = useSeekerIdentity(address)

  return <WalletUiChip onPress={onPress} signedIn={signedIn} wallet={{ address, name: domain ?? null }} />
}
