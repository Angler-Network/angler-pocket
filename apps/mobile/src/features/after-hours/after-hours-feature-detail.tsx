import type { AfterHoursItem } from '@angler-pocket/shared'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { RefreshControl } from 'react-native'

import { EmptyState } from '@/components/empty-state'
import { NEWS_CLOCK_MS } from '@/config'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { useAsOfLabel } from '@/features/after-hours/data-access/use-as-of-label'
import { useFollowing } from '@/features/after-hours/data-access/use-following'
import { AfterHoursUiActions } from '@/features/after-hours/ui/after-hours-ui-actions'
import { AfterHoursUiArticle } from '@/features/after-hours/ui/after-hours-ui-article'
import { AfterHoursUiNoReliablePrice } from '@/features/after-hours/ui/after-hours-ui-no-reliable-price'
import { AfterHoursUiRelated } from '@/features/after-hours/ui/after-hours-ui-related'
import { AfterHoursUiSummary } from '@/features/after-hours/ui/after-hours-ui-summary'
import { ApiUiPending } from '@/features/api/ui/api-ui-pending'
import { useNow } from '@/features/shell/data-access/use-now'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { formatPriceNote } from '@/features/after-hours/util/price-note'
import { useTokenPriceView } from '@/features/token/data-access/use-token-price-view'
import { TokenUiPriceSection } from '@/features/token/ui/token-ui-price-section'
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
  const price = useTokenPriceView(item.token.mint, { priceUsd: item.token.priceUsd, change24hPct: null })

  return (
    <ShellUiPage
      footer={
        <AfterHoursUiActions
          followLoaded={loaded}
          isFollowed={followed.includes(item.ticker)}
          onBuy={() => router.push({ pathname: '/swap/[id]', params: { id: item.id, side: 'buy' } })}
          onSell={() => router.push({ pathname: '/swap/[id]', params: { id: item.id, side: 'sell' } })}
          onToggleFollow={() => void toggle(item.ticker)}
          ticker={item.ticker}
        />
      }
      refreshControl={
        <RefreshControl
          onRefresh={() => {
            price.refetch()
            void feed.refetch()
          }}
          refreshing={price.isRefetching || feed.isRefetching}
        />
      }
    >
      <Stack.Screen options={{ title: item.ticker }} />
      <TokenUiPriceSection
        {...price.section}
        name={item.token.name}
        note={formatPriceNote(item.token)}
        symbol={formatStockSymbol(item.token.symbol, item.ticker)}
      />
      <AfterHoursUiSummary asOfLabel={asOfLabel} item={item} priceUsd={price.section.restingPriceUsd} />
      <AfterHoursUiArticle item={item} now={now} />
      <AfterHoursUiRelated
        items={related}
        now={now}
        onSelect={(id) => router.push({ pathname: '/after-hours/[id]', params: { id } })}
        ticker={item.ticker}
      />
    </ShellUiPage>
  )
}
