import type { Address } from '@solana/kit'

import { useApiHealth } from '@/features/api/data-access/use-api-health'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'

/**
 * The .skr name and Genesis Token of a wallet. In demo mode the portfolio is a recording of another wallet, so the
 * live lookups are skipped; they also wait for /health to avoid one RPC call that demo mode would not have made.
 */
export function useSeekerIdentity(address: Address) {
  const { data: health } = useApiHealth()
  const isDemo = health?.demo === true
  const lookupsEnabled = health !== undefined && !isDemo
  const { data: domain } = useGetPrimarySkrDomain(address, lookupsEnabled)
  const { data: isSeekerVerified } = useHasSeekerGenesisToken(address, lookupsEnabled)

  return { domain, isDemo, isSeekerVerified }
}
