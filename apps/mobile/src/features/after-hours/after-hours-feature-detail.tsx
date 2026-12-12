import type { AfterHoursItem } from '@angler-pocket/shared'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { RefreshControl } from 'react-native'

import { CoingeckoLogoAttribution } from '@/components/coingecko-logo-attribution'
import { EmptyState } from '@/components/empty-state'
import { NEWS_CLOCK_MS } from '@/config'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { useAsOfLabel } from '@/features/after-hours/data-access/use-as-of-label'
import { useFollowing } from '@/features/after-hours/data-access/use-following'
import { useStockChart } from '@/features/after-hours/data-access/use-stock-chart'
import { AfterHoursUiActions } from '@/features/after-hours/ui/after-hours-ui-actions'
import { AfterHoursUiFollow } from '@/features/after-hours/ui/after-hours-ui-follow'
import { AfterHoursUiInfoSheet } from '@/features/after-hours/ui/after-hours-ui-info-sheet'
import { AfterHoursUiNoReliablePrice } from '@/features/after-hours/ui/after-hours-ui-no-reliable-price'
import { AfterHoursUiPriceSection } from '@/features/after-hours/ui/after-hours-ui-price-section'
import { AfterHoursUiRelated } from '@/features/after-hours/ui/after-hours-ui-related'
import { AfterHoursUiStory } from '@/features/after-hours/ui/after-hours-ui-story'
import { AfterHoursUiTitle } from '@/features/after-hours/ui/after-hours-ui-title'
import { AfterHoursUiVenues } from '@/features/after-hours/ui/after-hours-ui-venues'
import { ApiUiPending } from '@/features/api/ui/api-ui-pending'
import { useNow } from '@/features/shell/data-access/use-now'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useHoldingBalance } from '@/features/swap/data-access/use-holding-balance'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { formatStockSymbol } from '@/lib/stock-symbol'

type DetailParams = { id?: string }

/** The story comes from the cached feed, so nothing but its id travels through the route. */
export function AfterHoursFeatureDetail() {
  const { id } = useLocalSearchParams<DetailParams>()
  const feed = useAfterHours()
  const item = feed.data?.items.find((candidate) => candidate.id === id)

  if (item !== undefined && feed.data !== undefined) {
    const related = feed.data.items.filter((other) => other.ticker === item.ticker && other.id !== item.id)
    return <AfterHoursDetail item={item} key={item.id} related={related} />
  }
  const unreliable = feed.data?.unreliable.find((story) => story.id === id)
  if (unreliable !== undefined) {
    return (
      <ShellUiPage>
        <AfterHoursUiNoReliablePrice story={unreliable} />
      </ShellUiPage>
    )
  }
  if (feed.data !== undefined) {
    return (
      <ShellUiPage>
        <EmptyState
          description="This story is no longer in the feed."
          icon="alert-circle-outline"
          title="Story not found"
        />
      </ShellUiPage>
    )
  }
  return (
    <ShellUiPage>
      <ApiUiPending error={feed.error?.error ?? null} label="Loading news" onRetry={() => void feed.refetch()} />
    </ShellUiPage>
  )
}

type AfterHoursDetailProps = {
  item: AfterHoursItem
  related: readonly AfterHoursItem[]
}

function AfterHoursDetail({ item, related }: AfterHoursDetailProps) {
  const router = useRouter()
  const feed = useAfterHours()
  const { followed, loaded, toggle } = useFollowing()
  const now = useNow(NEWS_CLOCK_MS)
  const asOfLabel = useAsOfLabel(feed.data?.asOf)
  const chart = useStockChart(item)
  const [infoOpen, setInfoOpen] = useState(false)
  const { address } = useActiveWallet()
  // Demo mode and a missing wallet give no balance: only a wallet that is known to hold none turns Sell off.
  const holding = useHoldingBalance(address ?? '', address === null ? null : item.token.mint)
  const symbol = formatStockSymbol(item.token.symbol, item.ticker)

  return (
    <ShellUiPage
      footer={
        <AfterHoursUiActions
          holdsNone={holding.balance === 0}
          onBuy={() => router.push({ pathname: '/swap/[id]', params: { id: item.id, side: 'buy' } })}
          onSell={() => router.push({ pathname: '/swap/[id]', params: { id: item.id, side: 'sell' } })}
        />
      }
      refreshControl={
        <RefreshControl
          onRefresh={() => {
            chart.refetch()
            void feed.refetch()
          }}
          refreshing={chart.isRefetching || feed.isRefetching}
        />
      }
    >
      <Stack.Screen
        options={{
          headerRight: () => (
            <AfterHoursUiFollow
              isFollowed={followed.includes(item.ticker)}
              loaded={loaded}
              onToggle={() => void toggle(item.ticker)}
              ticker={item.ticker}
            />
          ),
          headerTitle: () => <AfterHoursUiTitle company={item.company} symbol={symbol} />,
          title: item.company,
        }}
      />
      <AfterHoursUiPriceSection asOfLabel={asOfLabel} chart={chart} item={item} onInfo={() => setInfoOpen(true)} />
      <AfterHoursUiStory item={item} now={now} />
      <AfterHoursUiVenues venues={item.allVenues} />
      <AfterHoursUiRelated
        items={related}
        now={now}
        onSelect={(id) => router.push({ pathname: '/after-hours/[id]', params: { id } })}
        ticker={item.ticker}
      />
      <CoingeckoLogoAttribution />
      {infoOpen ? (
        <AfterHoursUiInfoSheet
          feedAsOf={feed.data?.asOf ?? null}
          item={item}
          onClose={() => setInfoOpen(false)}
          price={chart.restingPrice}
        />
      ) : null}
    </ShellUiPage>
  )
}
