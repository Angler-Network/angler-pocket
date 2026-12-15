import type { AfterHoursItem } from '@angler-pocket/shared'
import { useLocalSearchParams, useRouter } from 'expo-router'

import { StateFrame } from '@/components/ui/feedback/state-frame'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { buyVersionRoute } from '@/features/after-hours/util/versions/version-route'
import { AfterHoursStock } from '@/features/after-hours/after-hours-feature-stock'
import { AfterHoursUiNoReliablePrice } from '@/features/after-hours/ui/after-hours-ui-no-reliable-price'
import { ApiUiPending } from '@/components/api/api-ui-pending'
import { ShellUiPage } from '@/components/shell/shell-ui-page'

type DetailParams = { id?: string }

/** The story comes from the cached feed, so nothing but its id travels through the route. */
export function AfterHoursFeatureDetail() {
  const { id } = useLocalSearchParams<DetailParams>()
  const feed = useAfterHours()
  const item = feed.data?.items.find((candidate) => candidate.id === id)

  if (item !== undefined && feed.data !== undefined) {
    const related = feed.data.items.filter((other) => other.ticker === item.ticker && other.id !== item.id)
    return <AfterHoursStoryStock feed={feed} item={item} key={item.id} related={related} />
  }
  const unreliable = feed.data?.unreliable.find((story) => story.id === id)
  if (unreliable !== undefined) {
    return (
      <ShellUiPage>
        <AfterHoursUiNoReliablePrice company={unreliable.company} />
      </ShellUiPage>
    )
  }
  if (feed.data !== undefined) {
    return (
      <ShellUiPage>
        <StateFrame
          description="This story is no longer in the feed."
          icon="alert-circle-outline"
          title="Story not found"
        />
      </ShellUiPage>
    )
  }
  return (
    <ShellUiPage>
      <ApiUiPending
        error={feed.error?.error ?? null}
        label="Loading the story"
        layout="chart"
        onRetry={() => void feed.refetch()}
        subject="The story"
      />
    </ShellUiPage>
  )
}

type AfterHoursStoryStockProps = {
  feed: ReturnType<typeof useAfterHours>
  item: AfterHoursItem
  related: readonly AfterHoursItem[]
}

function AfterHoursStoryStock({ feed, item, related }: AfterHoursStoryStockProps) {
  const router = useRouter()

  return (
    <AfterHoursStock
      asOf={feed.data?.asOf}
      isRefetching={feed.isRefetching}
      noNews={false}
      onOpenStory={(id) => router.push({ pathname: '/after-hours/[id]', params: { id } })}
      onOpenVersion={(mint) => router.push(buyVersionRoute(item.ticker, mint))}
      onRefresh={() => void feed.refetch()}
      onTrade={(side) => router.push({ pathname: '/swap/[id]', params: { id: item.id, side } })}
      related={related}
      story={item}
      subject={item}
    />
  )
}
