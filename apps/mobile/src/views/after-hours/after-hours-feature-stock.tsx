import type { AfterHoursItem, SwapSide } from '@angler-pocket/shared'
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { RefreshControl } from 'react-native'

import { CoingeckoLogoAttribution } from '@/components/brand/coingecko-logo-attribution'
import { NEWS_CLOCK_MS } from '@/config'
import { useAsOfLabel } from '@/features/after-hours/data-access/use-as-of-label'
import { useAlertRule } from '@/features/alerts/data-access/use-alert-rule'
import { useSinceAlert } from '@/features/alerts/data-access/use-since-alert'
import { AlertsUiRuleCard } from '@/features/alerts/ui/alerts-ui-rule-card'
import { AlertsUiSinceCard } from '@/features/alerts/ui/alerts-ui-since-card'
import { useFollowing } from '@/features/alerts/data-access/use-following'
import { useNextOpen } from '@/features/after-hours/data-access/use-next-open'
import { useStockChart } from '@/features/after-hours/data-access/chart/use-stock-chart'
import { useStockSubject } from '@/features/after-hours/data-access/use-stock-subject'
import { useStockVenues } from '@/features/after-hours/data-access/use-stock-venues'
import { useStockVersions } from '@/features/after-hours/data-access/use-stock-versions'
import { AfterHoursUiActions } from '@/features/after-hours/ui/after-hours-ui-actions'
import { AfterHoursUiFollow } from '@/features/after-hours/ui/after-hours-ui-follow'
import { AfterHoursUiInfoSheet } from '@/features/after-hours/ui/after-hours-ui-info-sheet'
import { AfterHoursUiNextOpen } from '@/features/after-hours/ui/venues/after-hours-ui-next-open'
import { AfterHoursUiNoNews } from '@/features/after-hours/ui/after-hours-ui-no-news'
import { AfterHoursUiNoReliablePrice } from '@/features/after-hours/ui/after-hours-ui-no-reliable-price'
import { AfterHoursUiPriceSection } from '@/features/after-hours/ui/after-hours-ui-price-section'
import { AfterHoursUiRelated } from '@/features/after-hours/ui/after-hours-ui-related'
import { AfterHoursUiStory } from '@/features/after-hours/ui/after-hours-ui-story'
import { AfterHoursUiTitle } from '@/features/after-hours/ui/after-hours-ui-title'
import { AfterHoursUiWhereItTrades } from '@/features/after-hours/ui/venues/after-hours-ui-where-it-trades'
import { AfterHoursFeatureHeadlineMarkets } from '@/views/after-hours/after-hours-feature-headline-markets'
import { buyVersionRoute } from '@/features/after-hours/util/versions/version-route'
import type { StockSubject } from '@/features/after-hours/util/stock-subject'
import { ApiUiPending } from '@/components/api/api-ui-pending'
import { useNow } from '@/platform/shell/use-now'
import { ShellUiPage } from '@/components/shell/shell-ui-page'
import { useHoldingBalance } from '@/features/swap/data-access/use-holding-balance'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { formatStockSymbol } from '@/lib/market/stock-symbol'

/** A stock by its ticker: with the story that the feed ranks first for it, or with none. */
export function AfterHoursFeatureStock() {
  const { ticker } = useLocalSearchParams<{ ticker?: string }>()
  const router = useRouter()
  const lookup = useStockSubject(ticker)

  if (lookup.status === 'ready') {
    return (
      <AfterHoursStock
        asOf={lookup.asOf}
        isRefetching={lookup.isRefetching}
        key={lookup.subject.ticker}
        noNews={lookup.feedLoaded && lookup.story === null}
        onOpenStory={(id) => router.push({ pathname: '/after-hours/[id]', params: { id } })}
        onOpenVersion={(mint) => router.push(buyVersionRoute(lookup.subject.ticker, mint))}
        onRefresh={lookup.refetch}
        onTrade={(side) =>
          router.push({ pathname: '/swap/[id]', params: { id: lookup.subject.ticker, side, by: 'ticker' } })
        }
        related={lookup.related}
        story={lookup.story}
        subject={lookup.subject}
      />
    )
  }
  return (
    <ShellUiPage>
      {lookup.status === 'unpriced' ? (
        <AfterHoursUiNoReliablePrice company={ticker ?? 'This stock'} />
      ) : (
        <ApiUiPending
          error={lookup.status === 'failed' ? lookup.error : null}
          label="Loading the stock"
          layout="chart"
          onRetry={lookup.refetch}
          subject="The stock"
        />
      )}
    </ShellUiPage>
  )
}

type AfterHoursStockProps = {
  subject: StockSubject
  /** The story under the chart; null for a stock with none. */
  story: AfterHoursItem | null
  /** True when the feed has answered and has no story for the stock: the screen says so. */
  noNews: boolean
  /** The other stories about the same stock. */
  related: readonly AfterHoursItem[]
  /** The moment of the price and the liquidity on the screen. */
  asOf: string | undefined
  isRefetching: boolean
  onRefresh: () => void
  onTrade: (side: SwapSide) => void
  onOpenStory: (id: string) => void
  /** Opens the quote to buy the version of the stock with this mint. */
  onOpenVersion: (mint: string) => void
}

/** The stock screen: the price and its chart first, then the story if there is one, then Follow, Buy and Sell. */
export function AfterHoursStock({
  asOf,
  isRefetching,
  noNews,
  onOpenStory,
  onOpenVersion,
  onRefresh,
  onTrade,
  related,
  story,
  subject,
}: AfterHoursStockProps) {
  const { followed, loaded, toggle } = useFollowing()
  const now = useNow(NEWS_CLOCK_MS)
  const asOfLabel = useAsOfLabel(asOf)
  const chart = useStockChart(subject)
  const venues = useStockVenues(subject.ticker)
  const versions = useStockVersions(subject.ticker)
  const nextOpen = useNextOpen(subject.ticker)
  const alertRule = useAlertRule(subject.ticker)
  const sinceAlert = useSinceAlert(story?.id)
  const [infoOpen, setInfoOpen] = useState(false)
  // The sheet is a window over the whole app: it closes when another screen opens over this one.
  useFocusEffect(useCallback(() => () => setInfoOpen(false), []))
  // A trade is signed by the connected wallet, never by a sample on screen, so its balance decides whether Sell is offered.
  const { connectedAddress } = useActiveWallet()
  // Demo mode and a missing wallet give no balance: only a wallet that is known to hold none turns Sell off.
  const holding = useHoldingBalance(connectedAddress ?? '', connectedAddress === null ? null : subject.token.mint)
  const symbol = formatStockSymbol(subject.token.symbol, subject.ticker)

  return (
    <ShellUiPage
      footer={
        <AfterHoursUiActions
          holdsNone={holding.balance === 0}
          onBuy={() => onTrade('buy')}
          onSell={() => onTrade('sell')}
        />
      }
      refreshControl={
        <RefreshControl
          onRefresh={() => {
            chart.refetch()
            onRefresh()
          }}
          refreshing={chart.isRefetching || isRefetching}
        />
      }
    >
      <Stack.Screen
        options={{
          headerRight: () => (
            <AfterHoursUiFollow
              isFollowed={followed.includes(subject.ticker)}
              loaded={loaded}
              onToggle={() => void toggle(subject.ticker)}
              ticker={subject.ticker}
            />
          ),
          headerTitle: () => <AfterHoursUiTitle company={subject.company} symbol={symbol} />,
          title: subject.company,
        }}
      />
      <AfterHoursUiPriceSection asOfLabel={asOfLabel} chart={chart} item={subject} onInfo={() => setInfoOpen(true)} />
      {story === null ? noNews ? <AfterHoursUiNoNews /> : null : <AfterHoursUiStory item={story} now={now} />}
      {sinceAlert === null ? null : (
        <AlertsUiSinceCard
          checkedAt={sinceAlert.checkedAt}
          now={now}
          onOpenStory={onOpenStory}
          since={sinceAlert.since}
          ticker={subject.ticker}
        />
      )}
      {story === null ? null : (
        <AfterHoursFeatureHeadlineMarkets publishedAt={story.publishedAt} ticker={subject.ticker} />
      )}
      <AfterHoursUiWhereItTrades
        allVenues={subject.allVenues}
        venues={venues.venues}
        onOpenVersion={onOpenVersion}
        venuesLoading={venues.isLoading}
        versions={versions.versions}
      />
      <AfterHoursUiRelated items={related} now={now} onSelect={onOpenStory} ticker={subject.ticker} />
      <AlertsUiRuleCard
        loaded={alertRule.loaded}
        onChange={(patch) => void alertRule.change(patch)}
        rule={alertRule.rule}
        ticker={subject.ticker}
      />
      {nextOpen === null ? null : <AfterHoursUiNextOpen nextOpen={nextOpen} />}
      <CoingeckoLogoAttribution />
      {infoOpen ? (
        <AfterHoursUiInfoSheet
          feedAsOf={asOf ?? null}
          item={subject}
          onClose={() => setInfoOpen(false)}
          price={chart.restingPrice}
        />
      ) : null}
    </ShellUiPage>
  )
}
