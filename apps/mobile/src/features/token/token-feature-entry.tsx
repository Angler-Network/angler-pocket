import { solanaAddressSchema } from '@angler-pocket/shared'
import { Stack, useLocalSearchParams } from 'expo-router'
import { RefreshControl } from 'react-native'

import { EmptyState } from '@/components/empty-state'
import { NEWS_CLOCK_MS } from '@/config'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useCachedHolding } from '@/features/token/data-access/use-cached-holding'
import { useNow } from '@/features/shell/data-access/use-now'
import { useTokenNews } from '@/features/token/data-access/use-token-news'
import { useTokenPriceView } from '@/features/token/data-access/use-token-price-view'
import { TokenUiNews } from '@/features/token/ui/token-ui-news'
import { TokenUiPriceSection } from '@/features/token/ui/token-ui-price-section'
import { holdingLine } from '@/features/token/util/holding-line'

const MINT_PREFIX_LENGTH = 4
// The title while the token is not one of the holdings, which is where its name comes from.
const DEFAULT_TITLE = 'Token'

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
  const price = useTokenPriceView(mint, {
    priceUsd: holding?.priceUsd ?? null,
    change24hPct: holding?.change24hPct ?? null,
  })
  const news = useTokenNews(mint)
  const now = useNow(NEWS_CLOCK_MS)

  const newsItems = news.data?.items ?? []
  const newsStatus = news.data !== undefined ? 'ready' : news.error === null ? 'loading' : 'unavailable'

  return (
    <ShellUiPage
      refreshControl={
        <RefreshControl
          onRefresh={() => {
            price.refetch()
            void news.refetch()
          }}
          refreshing={price.isRefetching || news.isRefetching}
        />
      }
    >
      <Stack.Screen options={{ title: holding?.name ?? DEFAULT_TITLE }} />
      <TokenUiPriceSection
        {...price.section}
        holding={holding === undefined ? null : holdingLine(holding)}
        symbol={holding?.symbol ?? shortMint(mint)}
      />
      <TokenUiNews items={newsItems} now={now} status={newsStatus} />
    </ShellUiPage>
  )
}
