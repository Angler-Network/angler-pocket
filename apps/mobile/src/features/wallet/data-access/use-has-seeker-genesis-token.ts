import { hasSeekerGenesisToken } from '@solana-mobile/skr-genesis-token'
import type { Address } from '@solana/kit'
import { useQuery } from '@tanstack/react-query'

import { WALLET_QUERY_STALE_MS } from '@/config'
import { mainnetRpc } from '@/features/wallet/data-access/mainnet-rpc'

export function useHasSeekerGenesisToken(address: Address, enabled: boolean) {
  return useQuery({
    enabled,
    queryFn: () => hasSeekerGenesisToken(mainnetRpc, address),
    queryKey: ['has-seeker-genesis-token', address],
    staleTime: WALLET_QUERY_STALE_MS,
  })
}
