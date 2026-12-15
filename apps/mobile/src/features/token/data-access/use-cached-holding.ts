import type { Holding } from '@angler-pocket/shared'
import { useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'

import { cachedHolding } from '@/features/token/util/cached-holding'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'

/**
 * The holding this screen was opened from. It comes from the portfolio cache of the wallet on screen (the sample, while
 * the sample is on, as on the Portfolio tab), which is already parsed against the schema, so the name and symbol never
 * travel through the route where a deep link could set them. No wallet, no holding.
 */
export function useCachedHolding(mint: string): Holding | undefined {
  const queryClient = useQueryClient()
  const { address } = useActiveWallet()

  return useMemo(() => cachedHolding(queryClient, address, mint), [address, mint, queryClient])
}
