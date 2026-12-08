import { getPrimarySkrDomain } from '@solana-mobile/skr-domain'
import type { Address } from '@solana/kit'
import { useQuery } from '@tanstack/react-query'

import { WALLET_QUERY_STALE_MS } from '@/config'
import { mainnetRpc } from '@/features/wallet/data-access/mainnet-rpc'

export function useGetPrimarySkrDomain(address: Address, enabled: boolean) {
  return useQuery({
    enabled,
    queryFn: () => getPrimarySkrDomain(mainnetRpc, address),
    queryKey: ['get-primary-skr-domain', address],
    staleTime: WALLET_QUERY_STALE_MS,
  })
}
