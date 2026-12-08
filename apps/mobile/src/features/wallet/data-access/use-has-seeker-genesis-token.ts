import { hasSeekerGenesisToken } from '@solana-mobile/skr-genesis-token'
import type { Address } from '@solana/kit'
import { skipToken, useQuery } from '@tanstack/react-query'

import { WALLET_QUERY_STALE_MS } from '@/config'
import { mainnetRpc } from '@/features/wallet/data-access/mainnet-rpc'

/** Disabled while `address` is null. */
export function useHasSeekerGenesisToken(address: Address | null) {
  return useQuery({
    queryFn: address === null ? skipToken : () => hasSeekerGenesisToken(mainnetRpc, address),
    queryKey: ['has-seeker-genesis-token', address],
    staleTime: WALLET_QUERY_STALE_MS,
  })
}
