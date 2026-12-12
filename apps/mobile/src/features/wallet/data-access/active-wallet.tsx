import { address as toAddress, type Address } from '@solana/kit'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { createContext, type PropsWithChildren, useContext, useMemo, useState } from 'react'

import { config } from '@/config'

type ActiveWallet = {
  /** The sample wallet when chosen, else the connected account, else null. */
  address: Address | null
  /** The connected account, also while a sample is on screen: alerts and trades belong to this wallet, never to the sample. */
  connectedAddress: Address | null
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

  // A sample is looked at on purpose, also from an empty wallet. A wallet that connects, or disconnects, ends it: the
  // user is then looking at that wallet, and a disconnect must not bring the sample back.
  const connected = account?.address ?? null
  const [seen, setSeen] = useState(connected)
  if (seen !== connected) {
    setSeen(connected)
    setSampleActive(false)
  }

  const isSample = sampleActive && config.sampleWallet !== undefined
  const address = isSample && config.sampleWallet ? toAddress(config.sampleWallet) : connected

  const value = useMemo<ActiveWallet>(
    () => ({
      address,
      connectedAddress: connected,
      isSample,
      canTrySample: config.sampleWallet !== undefined,
      trySample: () => setSampleActive(true),
      exitSample: () => setSampleActive(false),
    }),
    [address, connected, isSample],
  )

  return <ActiveWalletContext value={value}>{children}</ActiveWalletContext>
}

export function useActiveWallet(): ActiveWallet {
  const value = useContext(ActiveWalletContext)
  if (value === null) throw new Error('useActiveWallet must be used inside ActiveWalletProvider')
  return value
}
