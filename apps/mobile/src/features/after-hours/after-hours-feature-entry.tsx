import { useRouter } from 'expo-router'
import { RefreshControl } from 'react-native'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { NEWS_CLOCK_MS } from '@/config'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { useAsOfLabel } from '@/features/after-hours/data-access/use-as-of-label'
import { useFollowing } from '@/features/after-hours/data-access/use-following'
import { AfterHoursUiContent } from '@/features/after-hours/ui/after-hours-ui-content'
import { AfterHoursUiIntro } from '@/features/after-hours/ui/after-hours-ui-intro'
import { useApiHealth } from '@/features/api/data-access/use-api-health'
import { useNow } from '@/features/shell/data-access/use-now'
import { useRefreshOnFocus } from '@/features/shell/data-access/use-refresh-on-focus'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'

const REFRESH_KEYS = [['after-hours']] as const

export function AfterHoursFeatureEntry() {
  const router = useRouter()
  const feed = useAfterHours()
  const { data: health } = useApiHealth()
  const { followed } = useFollowing()
  const asOfLabel = useAsOfLabel(feed.data?.asOf)
  const now = useNow(NEWS_CLOCK_MS)
  useRefreshOnFocus(REFRESH_KEYS)

  return (
    <ShellUiPage
      refreshControl={<RefreshControl onRefresh={() => void feed.refetch()} refreshing={feed.isRefetching} />}
    >
      <AfterHoursUiIntro isDemo={health?.demo === true} />
      <AfterHoursUiContent
        asOfLabel={asOfLabel}
        error={feed.error?.error ?? null}
        followed={followed}
        items={feed.data?.items}
        now={now}
        onRetry={() => void feed.refetch()}
        onSelect={(id) => router.push({ pathname: '/after-hours/[id]', params: { id } })}
      />
      <CoingeckoAttribution />
    </ShellUiPage>
  )
}
