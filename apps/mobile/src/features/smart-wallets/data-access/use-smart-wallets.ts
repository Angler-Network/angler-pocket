import type { SmartWallets } from '@angler-pocket/shared'

import { smartWallets } from '@/config'
import { apiClient } from '@/platform/api/api'
import { unwrap } from '@/platform/api/api-client'
import { useApiQuery } from '@/platform/api/use-api-query'

const smartWalletsKey = ['smart-wallets'] as const

/** The wallets with a track record before news, ranked by the backend. */
export function useSmartWallets() {
  const query = useApiQuery<SmartWallets>({
    queryKey: smartWalletsKey,
    queryFn: async () => unwrap(await apiClient.getSmartWallets()),
    staleTime: smartWallets.staleMs,
  })
  return {
    wallets: query.data,
    error: query.error?.error ?? null,
    refetch: () => void query.refetch(),
  }
}
