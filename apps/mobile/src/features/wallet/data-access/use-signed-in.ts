import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useCallback } from 'react'

import {
  clearSignedInWallet,
  readSignedInWallet,
  saveSignedInWallet,
} from '@/features/wallet/data-access/signed-in-store'

const signedInKey = ['signed-in-wallet'] as const

/** Whether the connected wallet has signed in. The signed-in address is kept, so the check survives a restart. */
export function useSignedIn() {
  const { account } = useMobileWallet()
  const queryClient = useQueryClient()
  const { data } = useQuery({ queryKey: signedInKey, queryFn: readSignedInWallet, staleTime: Infinity })

  const markSignedIn = useCallback(
    async (address: string) => {
      queryClient.setQueryData(signedInKey, address)
      await saveSignedInWallet(address).catch(() => undefined)
    },
    [queryClient],
  )

  const clearSignedIn = useCallback(async () => {
    queryClient.setQueryData(signedInKey, null)
    await clearSignedInWallet().catch(() => undefined)
  }, [queryClient])

  return { clearSignedIn, markSignedIn, signedIn: account != null && data === account.address }
}
