import { getPrimarySkrDomain } from '@solana-mobile/skr-domain'
import type { Address } from '@solana/kit'
import { skipToken, useQuery } from '@tanstack/react-query'

import { WALLET_QUERY_STALE_MS } from '@/config'
import { mainnetRpc } from '@/features/wallet/data-access/mainnet-rpc'

/** Disabled while `address` is null. */
export function useGetPrimarySkrDomain(address: Address | null) {
  return useQuery({
    queryFn: address === null ? skipToken : () => getPrimarySkrDomain(mainnetRpc, address),
    queryKey: ['get-primary-skr-domain', address],
    staleTime: WALLET_QUERY_STALE_MS,
  })
}
