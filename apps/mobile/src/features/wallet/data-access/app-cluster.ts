import { createSolanaMainnet } from '@wallet-ui/react-native-kit'

import { config } from '@/config'

// The product reads mainnet balances, so the wallet always authorizes against mainnet.
export const appCluster = createSolanaMainnet({ label: 'Mainnet', url: config.rpcUrl })
