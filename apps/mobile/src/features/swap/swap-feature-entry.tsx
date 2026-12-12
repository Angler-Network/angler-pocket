import { swapSideSchema, type AfterHoursItem, type SwapSide } from '@angler-pocket/shared'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'

import { EmptyState } from '@/components/empty-state'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { AfterHoursUiNoReliablePrice } from '@/features/after-hours/ui/after-hours-ui-no-reliable-price'
import { ApiUiPending } from '@/features/api/ui/api-ui-pending'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { useConnectWallet } from '@/features/wallet/data-access/use-connect-wallet'
import { WalletFeatureConnectCard } from '@/features/wallet/wallet-feature-connect-card'
import { SwapFeatureTrade } from '@/features/swap/swap-feature-trade'

type SwapParams = { id?: string; side?: string; prepared?: string }

/** Buy or sell the token of one After Hours story. The story comes from the cached feed, by id. */
export function SwapFeatureEntry() {
  const { id, prepared, side: sideParam } = useLocalSearchParams<SwapParams>()
  const side = swapSideSchema.safeParse(sideParam)
  const feed = useAfterHours()
  const item = feed.data?.items.find((candidate) => candidate.id === id)
  // The cached feed may be older than the story of the alert: the link is called invalid only by a feed that was read
  // after this screen opened.
  const [openedAt] = useState(() => Date.now())
  const feedIsFresh = feed.dataUpdatedAt >= openedAt
  const staleWithoutStory = feed.data !== undefined && item === undefined && !feedIsFresh
  const { error: feedError, isFetching, refetch } = feed
  useEffect(() => {
    if (staleWithoutStory && !isFetching && feedError === null) void refetch()
  }, [staleWithoutStory, isFetching, feedError, refetch])

  const unreliable = feed.data?.unreliable.find((story) => story.id === id)
  if (side.success && unreliable !== undefined) {
    return (
      <ShellUiPage>
        <AfterHoursUiNoReliablePrice story={unreliable} />
      </ShellUiPage>
    )
  }
  if (!side.success || (feed.data !== undefined && item === undefined && feedIsFresh)) {
    return (
      <ShellUiPage>
        <EmptyState description="This link is not valid." icon="alert-circle-outline" title="Cannot trade" />
      </ShellUiPage>
    )
  }
  if (item === undefined) {
    return (
      <ShellUiPage>
        <ApiUiPending error={feed.error?.error ?? null} label="Loading the trade" onRetry={() => void feed.refetch()} />
      </ShellUiPage>
    )
  }
  return <SwapWithWallet item={item} prepared={prepared === '1'} side={side.data} />
}

/** A trade is signed by the connected wallet. A sample wallet is only an address, and it does not replace the connected wallet. */
function SwapWithWallet({ item, prepared, side }: { item: AfterHoursItem; prepared: boolean; side: SwapSide }) {
  const connect = useConnectWallet()
  const { connectedAddress: address } = useActiveWallet()
  if (address === null) {
    return (
      <ShellUiPage>
        <WalletFeatureConnectCard
          connect={connect}
          description="Buying or selling is signed in your wallet. Nothing is sent without your approval."
          title="Connect a wallet to trade"
        />
      </ShellUiPage>
    )
  }
  // Keyed by the wallet, the story and the side, so a quote never reaches another wallet, and a link to the same story with the
  // other side (the Sell button of an alert while the Buy screen is open) starts a new trade.
  return (
    <SwapFeatureTrade
      item={item}
      key={`${address}:${item.id}:${side}`}
      prepared={prepared}
      side={side}
      wallet={address}
    />
  )
}
