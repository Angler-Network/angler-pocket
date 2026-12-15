import { swapSideSchema, type SwapSide } from '@angler-pocket/shared'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'

import { StateFrame } from '@/components/ui/feedback/state-frame'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { useStockSubject } from '@/features/after-hours/data-access/use-stock-subject'
import { AfterHoursUiNoReliablePrice } from '@/features/after-hours/ui/after-hours-ui-no-reliable-price'
import type { TradeStock } from '@/features/after-hours/util/stock-subject'
import { useStockVersions } from '@/features/after-hours/data-access/use-stock-versions'
import { ApiUiPending } from '@/components/api/api-ui-pending'
import { ShellUiPage } from '@/components/shell/shell-ui-page'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { useConnectWallet } from '@/features/wallet/data-access/use-connect-wallet'
import { WalletFeatureConnectCard } from '@/features/wallet/wallet-feature-connect-card'
import { SwapFeatureTrade } from '@/features/swap/swap-feature-trade'

type SwapParams = { id?: string; side?: string; prepared?: string; by?: string; mint?: string }

/**
 * Buy or sell a stock: `by=ticker` names it by its ticker (a stock with no story), otherwise `id` is the id of a story. With
 * `mint`, the trade is of that tokenized version of the stock, not of the most liquid one.
 */
export function SwapFeatureEntry() {
  const { by } = useLocalSearchParams<SwapParams>()
  return by === 'ticker' ? <SwapByTicker /> : <SwapByStory />
}

/** The stock comes from the board, so a stock with no story in the feed can be traded. */
function SwapByTicker() {
  const { id: ticker, mint, prepared, side: sideParam } = useLocalSearchParams<SwapParams>()
  const side = swapSideSchema.safeParse(sideParam)
  const lookup = useStockSubject(ticker)
  const versions = useStockVersions(mint === undefined ? undefined : ticker)
  const version = versions.versions?.versions.find((candidate) => candidate.token.mint === mint)

  if (!side.success || lookup.status === 'unpriced' || (mint !== undefined && !versions.isLoading && !version)) {
    return (
      <ShellUiPage>
        <StateFrame description="This link is not valid." icon="alert-circle-outline" title="Cannot trade" />
      </ShellUiPage>
    )
  }
  if (lookup.status !== 'ready' || (mint !== undefined && !version)) {
    return (
      <ShellUiPage>
        <ApiUiPending
          error={lookup.status === 'failed' ? lookup.error : null}
          label="Loading the trade"
          layout="chart"
          onRetry={lookup.refetch}
          subject="The trade"
        />
      </ShellUiPage>
    )
  }
  const item = version ? { ...lookup.subject, token: version.token } : lookup.subject
  return <SwapWithWallet asOf={lookup.asOf} item={item} prepared={prepared === '1'} side={side.data} />
}

/** The story comes from the cached feed, by id. */
function SwapByStory() {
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
        <AfterHoursUiNoReliablePrice company={unreliable.company} />
      </ShellUiPage>
    )
  }
  if (!side.success || (feed.data !== undefined && item === undefined && feedIsFresh)) {
    return (
      <ShellUiPage>
        <StateFrame description="This link is not valid." icon="alert-circle-outline" title="Cannot trade" />
      </ShellUiPage>
    )
  }
  if (item === undefined) {
    return (
      <ShellUiPage>
        <ApiUiPending
          error={feed.error?.error ?? null}
          label="Loading the trade"
          layout="chart"
          onRetry={() => void feed.refetch()}
          subject="The trade"
        />
      </ShellUiPage>
    )
  }
  return (
    <SwapWithWallet asOf={feed.data?.asOf} item={item} prepared={prepared === '1'} side={side.data} storyId={item.id} />
  )
}

/** A trade is signed by the connected wallet. A sample wallet is only an address, and it does not replace the connected wallet. */
function SwapWithWallet({
  asOf,
  item,
  prepared,
  side,
  storyId,
}: {
  /** The moment of the price on screen; undefined while the feed has not said. */
  asOf: string | undefined
  item: TradeStock
  prepared: boolean
  side: SwapSide
  /** The story the trade was opened from, so the screen can say what changed since its alert. */
  storyId?: string
}) {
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
  // Keyed by the wallet, the stock and the side, so a quote never reaches another wallet, and a link to the same stock with the
  // other side (the Sell button of an alert while the Buy screen is open) starts a new trade.
  return (
    <SwapFeatureTrade
      asOf={asOf}
      item={item}
      key={`${address}:${item.ticker}:${item.token.mint}:${side}`}
      prepared={prepared}
      side={side}
      storyId={storyId}
      wallet={address}
    />
  )
}
