import { createSolanaRpc } from '@solana/kit'

import { config } from '@/config'

// .skr domains and Seeker Genesis Tokens live on mainnet no matter which cluster the app targets.
export const mainnetRpc = createSolanaRpc(config.rpcUrl)
