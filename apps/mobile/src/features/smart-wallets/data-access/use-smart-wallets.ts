import type { SmartWallets } from '@angler-pocket/shared'
import { useQuery } from '@tanstack/react-query'

import { smartWallets } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { type ApiFailure, unwrap } from '@/features/api/data-access/api-client'
import { retryApiQuery } from '@/features/api/data-access/retry-api-query'

const smartWalletsKey = ['smart-wallets'] as const

/** The wallets with a track record before news, ranked by the backend. */
export function useSmartWallets() {
  const query = useQuery<SmartWallets, ApiFailure>({
    queryKey: smartWalletsKey,
    queryFn: async () => unwrap(await apiClient.getSmartWallets()),
    staleTime: smartWallets.staleMs,
    retry: retryApiQuery,
  })
  return {
    wallets: query.data,
    error: query.error?.error ?? null,
    refetch: () => void query.refetch(),
  }
}
