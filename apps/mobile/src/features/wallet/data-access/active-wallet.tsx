import { address as toAddress, type Address } from '@solana/kit'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { createContext, type PropsWithChildren, useContext, useMemo, useState } from 'react'

import { config } from '@/config'

type ActiveWallet = {
  /** The connected account, else the sample wallet when chosen, else null. */
  address: Address | null
  isSample: boolean
  canTrySample: boolean
  trySample: () => void
  exitSample: () => void
}

const ActiveWalletContext = createContext<ActiveWallet | null>(null)

/** One wallet choice for every tab, so each tab reads the same portfolio from the query cache. */
export function ActiveWalletProvider({ children }: PropsWithChildren) {
  const { account } = useMobileWallet()
  const [sampleActive, setSampleActive] = useState(false)

  // A real wallet replaces the sample for good: disconnecting must not bring the sample back.
  if (account && sampleActive) setSampleActive(false)

  const isSample = !account && sampleActive && config.sampleWallet !== undefined
  const address = account?.address ?? (isSample && config.sampleWallet ? toAddress(config.sampleWallet) : null)

  const value = useMemo<ActiveWallet>(
    () => ({
      address,
      isSample,
      canTrySample: config.sampleWallet !== undefined,
      trySample: () => setSampleActive(true),
      exitSample: () => setSampleActive(false),
    }),
    [address, isSample],
  )

  return <ActiveWalletContext value={value}>{children}</ActiveWalletContext>
}

export function useActiveWallet(): ActiveWallet {
  const value = useContext(ActiveWalletContext)
  if (value === null) throw new Error('useActiveWallet must be used inside ActiveWalletProvider')
  return value
}
