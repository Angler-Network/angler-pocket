import { solanaAddressSchema } from '@angler-pocket/shared'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { RefreshControl } from 'react-native'

import { EmptyState } from '@/components/empty-state'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useChartTheme } from '@/features/token/data-access/use-chart-theme'
import { useTokenChart } from '@/features/token/data-access/use-token-chart'
import { useTokenNews } from '@/features/token/data-access/use-token-news'
import { TokenUiChart } from '@/features/token/ui/token-ui-chart'
import { TokenUiHeader } from '@/features/token/ui/token-ui-header'
import { TokenUiNews } from '@/features/token/ui/token-ui-news'
import { type ChartPoint, periodChangePct } from '@/lib/chart-points'

const MINT_PREFIX_LENGTH = 4

type TokenParams = { mint?: string; name?: string; symbol?: string }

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
  const symbol = params.symbol ?? shortMint(mint.data)
  return <TokenScreen mint={mint.data} name={params.name ?? symbol} symbol={symbol} />
}

type TokenScreenProps = { mint: string; name: string; symbol: string }

function TokenScreen({ mint, name, symbol }: TokenScreenProps) {
  const chart = useTokenChart(mint)
  const news = useTokenNews(mint)
  const [activeTime, setActiveTime] = useState<number | null>(null)

  const change = periodChangePct(chart.points)
  const theme = useChartTheme(change !== null && change < 0 ? 'down' : 'up')

  const touched: ChartPoint | undefined =
    activeTime === null ? undefined : chart.points.find((point) => point.time === activeTime)
  const latest = chart.dayPoints[chart.dayPoints.length - 1]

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
      <TokenUiHeader
        change24hPct={periodChangePct(chart.dayPoints)}
        name={name}
        priceUsd={touched?.close ?? latest?.close ?? null}
        symbol={symbol}
      />
      <TokenUiChart
        onActiveTimeChange={setActiveTime}
        onTimeframeChange={chart.setTimeframe}
        points={chart.points}
        problem={chart.problem}
        theme={theme}
        timeframe={chart.timeframe}
      />
      <TokenUiNews items={newsItems} now={news.dataUpdatedAt} status={newsStatus} />
    </ShellUiPage>
  )
}
