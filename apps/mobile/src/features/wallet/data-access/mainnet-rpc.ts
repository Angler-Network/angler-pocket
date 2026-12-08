import { createSolanaRpc } from '@solana/kit'

import { config } from '@/config'

// .skr domains and Seeker Genesis Tokens live on mainnet; the API proxies the RPC call.
export const mainnetRpc = createSolanaRpc(config.rpcUrl)
