import type { SmartWallet } from '@angler-pocket/shared'

import { ListCard } from '@/components/ui/data/list-card'

import { SmartWalletsUiRow } from './smart-wallets-ui-row'

type SmartWalletsUiListProps = {
  wallets: readonly SmartWallet[]
  followed: ReadonlySet<string>
  now: number
  onOpen: (wallet: string) => void
  onToggleFollow: (wallet: string) => void
}

export function SmartWalletsUiList({ followed, now, onOpen, onToggleFollow, wallets }: SmartWalletsUiListProps) {
  return (
    <ListCard count={wallets.length} testID="wallet-list" title="Wallets">
      {wallets.map((wallet) => (
        <SmartWalletsUiRow
          isFollowed={followed.has(wallet.wallet)}
          key={wallet.wallet}
          now={now}
          onOpen={onOpen}
          onToggleFollow={onToggleFollow}
          wallet={wallet}
        />
      ))}
    </ListCard>
  )
}
