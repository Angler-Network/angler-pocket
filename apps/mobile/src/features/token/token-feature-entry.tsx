import { solanaAddressSchema } from '@angler-pocket/shared'
import { useLocalSearchParams } from 'expo-router'
import { RefreshControl } from 'react-native'

import { EmptyState } from '@/components/empty-state'
import { NEWS_CLOCK_MS } from '@/config'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useCachedHolding } from '@/features/token/data-access/use-cached-holding'
import { useChartTheme } from '@/features/token/data-access/use-chart-theme'
import { useNow } from '@/features/token/data-access/use-now'
import { useTokenChart } from '@/features/token/data-access/use-token-chart'
import { useTokenNews } from '@/features/token/data-access/use-token-news'
import { TokenUiNews } from '@/features/token/ui/token-ui-news'
import { TokenUiPriceSection } from '@/features/token/ui/token-ui-price-section'
import { periodChangePct } from '@/lib/chart-points'

const MINT_PREFIX_LENGTH = 4

type TokenParams = { mint?: string }

function shortMint(mint: string): string {
  return `${mint.slice(0, MINT_PREFIX_LENGTH)}…${mint.slice(-MINT_PREFIX_LENGTH)}`
}

export function TokenFeatureEntry() {
  const params = useLocalSearchParams<TokenParams>()
  const mint = solanaAddressSchema.safeParse(params.mint)

  if (!mint.success) {
    return (
      <ShellUiPage>
        <EmptyState
          description="This link does not point to a Solana token."
          icon="alert-circle-outline"
          title="Unknown token"
        />
      </ShellUiPage>
    )
  }
  return <TokenScreen key={mint.data} mint={mint.data} />
}

function TokenScreen({ mint }: { mint: string }) {
  const holding = useCachedHolding(mint)
  const chart = useTokenChart(mint)
  const news = useTokenNews(mint)
  const now = useNow(NEWS_CLOCK_MS)

  const change = periodChangePct(chart.points)
  const theme = useChartTheme(change !== null && change < 0 ? 'down' : 'up')

  // Fallbacks, in order: the 24 h series, the chart that is on screen, the row the screen was opened from.
  const restingPriceUsd = chart.dayPoints.at(-1)?.close ?? chart.points.at(-1)?.close ?? holding?.priceUsd ?? null
  const change24hPct = periodChangePct(chart.dayPoints) ?? holding?.change24hPct ?? null

  const newsItems = news.data?.items ?? []
  const newsStatus = news.data !== undefined ? 'ready' : news.error === null ? 'loading' : 'unavailable'

  return (
    <ShellUiPage
      refreshControl={
        <RefreshControl
          onRefresh={() => {
            chart.refetch()
            void news.refetch()
          }}
          refreshing={chart.isRefetching || news.isRefetching}
        />
      }
    >
      <TokenUiPriceSection
        change24hPct={change24hPct}
        name={holding?.name ?? 'Token'}
        onTimeframeChange={chart.setTimeframe}
        points={chart.points}
        problem={chart.problem}
        restingPriceUsd={restingPriceUsd}
        symbol={holding?.symbol ?? shortMint(mint)}
        theme={theme}
        timeframe={chart.timeframe}
      />
      <TokenUiNews items={newsItems} now={now} status={newsStatus} />
    </ShellUiPage>
  )
}
